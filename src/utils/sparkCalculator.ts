export type WorkloadProfile = 'standard' | 'heavy-join' | 'streaming';
export type CoreChoice = 'auto' | 4 | 5;

export interface CalculatorInput {
  dataGb: number;
  totalCores: number;
  splitSizeMb: 128 | 256;
  shufflePct: number;
  workload: WorkloadProfile;
  coreChoice: CoreChoice;
  adaptiveEnabled: boolean;
}

export interface CalculatorResult {
  executorCores: number;
  executorCount: number;
  activeSlots: number;
  unallocatedCores: number;
  executorHeapGb: number;
  memoryOverheadGb: number;
  totalContainerGb: number;
  unifiedPoolGb: number;
  storageFloorGb: number;
  totalClusterRamGb: number;
  inputTasks: number;
  wavesPerScan: number;
  shuffleGb: number;
  rawTargetPartitions: number;
  recommendedShufflePartitions: number;
  advisoryPartitionMb: number;
  compressedOopsOk: boolean;
  warnings: { level: 'good' | 'warn' | 'tip'; title: string; detail: string }[];
  sparkConfCode: string;
  sparkSubmitCmd: string;
}

export function calculateSparkSizing(input: CalculatorInput): CalculatorResult {
  const dataGb = Math.max(1, input.dataGb);
  const totalCores = Math.max(4, input.totalCores);
  const splitSizeMb = input.splitSizeMb;

  // Choose 4 or 5 cores per executor cleanly (prefers exact divisor so 0 cores are wasted)
  let executorCores = 5;
  if (input.coreChoice === 4 || input.coreChoice === 5) {
    executorCores = input.coreChoice;
  } else if (totalCores % 5 === 0) {
    executorCores = 5;
  } else if (totalCores % 4 === 0) {
    executorCores = 4;
  } else {
    executorCores = totalCores >= 100 ? 5 : 4;
  }

  const executorCount = Math.max(1, Math.floor(totalCores / executorCores));
  const activeSlots = executorCount * executorCores;
  const unallocatedCores = Math.max(0, totalCores - activeSlots);

  // Scale JVM Heap cleanly per core while ALWAYS staying <= 29 GB (<32 GB Compressed Oops cliff!)
  const gbPerCore = input.workload === 'heavy-join' ? 5.6 : input.workload === 'streaming' ? 4.5 : 4.0;
  const rawHeap = Math.round(executorCores * gbPerCore);
  const executorHeapGb = Math.min(29, Math.max(8, rawHeap));

  // Container overhead (20–25% for Arrow/Python UDF/Netty/RocksDB)
  const overheadPct = input.workload === 'heavy-join' || input.workload === 'streaming' ? 0.22 : 0.2;
  const memoryOverheadGb = Math.max(2, Math.ceil(executorHeapGb * overheadPct));
  const totalContainerGb = executorHeapGb + memoryOverheadGb;
  const totalClusterRamGb = executorCount * totalContainerGb;

  const usableHeap = Math.max(1, executorHeapGb - 0.3);
  const unifiedPoolGb = Number((usableHeap * 0.6).toFixed(1));
  const storageFloorGb = Number((unifiedPoolGb * 0.5).toFixed(1));

  // Task & Wave math
  const inputTasks = Math.max(1, Math.ceil((dataGb * 1024) / splitSizeMb));
  const wavesPerScan = Math.max(1, Math.ceil(inputTasks / activeSlots));

  // Shuffle partition math: distinguish raw byte division vs Driver-safe AQE config
  const shuffleGb = Math.max(1, Math.round((dataGb * input.shufflePct) / 100));
  const rawTargetPartitions = Math.max(
    activeSlots * 2,
    Math.ceil((shuffleGb * 1024) / splitSizeMb)
  );

  // With AQE enabled, setting >8,000 initial shuffle partitions risks Driver MapStatus RPC bloat
  const aqeAdvisoryMb = dataGb >= 2000 ? 256 : splitSizeMb;
  const aqeSafeCeiling = Math.min(8000, Math.max(activeSlots * 3, Math.ceil((shuffleGb * 1024) / aqeAdvisoryMb)));
  const recommendedShufflePartitions = input.adaptiveEnabled
    ? aqeSafeCeiling
    : rawTargetPartitions;

  const warnings: CalculatorResult['warnings'] = [];

  if (rawTargetPartitions > 8000) {
    warnings.push({
      level: 'warn',
      title: `High Raw Partition Count (${rawTargetPartitions.toLocaleString()} @ ${splitSizeMb} MB)`,
      detail: input.adaptiveEnabled
        ? `Raw 128 MB math yields ${rawTargetPartitions.toLocaleString()} partitions. AQE lets you start safely at ${recommendedShufflePartitions.toLocaleString()} partitions (${aqeAdvisoryMb} MB splits) so Driver MapOutputTracker stays fast!`
        : `Without AQE, ${rawTargetPartitions.toLocaleString()} partitions can bloat Driver shuffle block tracking and create thousands of tiny S3 files.`,
    });
  }

  if (wavesPerScan > 40 && splitSizeMb === 128) {
    warnings.push({
      level: 'tip',
      title: `${wavesPerScan} Waves at 128 MB — Try 256 MB Split Size`,
      detail: `At ${dataGb} GB and ${activeSlots} slots, 128 MB splits take ${wavesPerScan} sequential waves. Raising maxPartitionBytes to 256 MB cuts tasks in half (~${Math.ceil(wavesPerScan / 2)} waves) and slashes Driver RPC delay.`,
    });
  } else {
    warnings.push({
      level: 'good',
      title: `Healthy Wave Ratio (${wavesPerScan} waves across ${activeSlots} active core slots)`,
      detail: `${executorCount} Executors × ${executorCores} Cores runs ${inputTasks.toLocaleString()} tasks smoothly with balanced utilization.`,
    });
  }

  if (executorHeapGb <= 29) {
    warnings.push({
      level: 'good',
      title: `Compressed Oops Safe (${executorHeapGb} GB Heap < 31 GB Cliff)`,
      detail: `Each Executor fits comfortably under 32 GB heap so JVM pointers stay 32-bit, leaving ${memoryOverheadGb} GB off-heap overhead for Netty/Arrow/Python.`,
    });
  }

  const sparkConfCode = `spark.conf.set("spark.executor.instances", "${executorCount}")
spark.conf.set("spark.executor.cores", "${executorCores}")
spark.conf.set("spark.executor.memory", "${executorHeapGb}g")
spark.conf.set("spark.executor.memoryOverhead", "${memoryOverheadGb}g")
spark.conf.set("spark.sql.files.maxPartitionBytes", "${splitSizeMb}m")
spark.conf.set("spark.sql.shuffle.partitions", "${recommendedShufflePartitions}")
spark.conf.set("spark.sql.adaptive.enabled", "${input.adaptiveEnabled}")${
    input.adaptiveEnabled
      ? `\nspark.conf.set("spark.sql.adaptive.coalescePartitions.enabled", "true")\nspark.conf.set("spark.sql.adaptive.advisoryPartitionSizeInBytes", "${aqeAdvisoryMb}m")\nspark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")`
      : ''
  }`;

  const sparkSubmitCmd = `spark-submit --deploy-mode cluster \\
  --num-executors ${executorCount} \\
  --executor-cores ${executorCores} \\
  --executor-memory ${executorHeapGb}g \\
  --conf spark.executor.memoryOverhead=${memoryOverheadGb}g \\
  --conf spark.sql.files.maxPartitionBytes=${splitSizeMb}m \\
  --conf spark.sql.shuffle.partitions=${recommendedShufflePartitions} \\
  --conf spark.sql.adaptive.enabled=${input.adaptiveEnabled} \\
  your_job.py`;

  return {
    executorCores,
    executorCount,
    activeSlots,
    unallocatedCores,
    executorHeapGb,
    memoryOverheadGb,
    totalContainerGb,
    unifiedPoolGb,
    storageFloorGb,
    totalClusterRamGb,
    inputTasks,
    wavesPerScan,
    shuffleGb,
    rawTargetPartitions,
    recommendedShufflePartitions,
    advisoryPartitionMb: aqeAdvisoryMb,
    compressedOopsOk: executorHeapGb < 31,
    warnings,
    sparkConfCode,
    sparkSubmitCmd,
  };
}
