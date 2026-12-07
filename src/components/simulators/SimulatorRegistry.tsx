import React from 'react';
import { SimulatorId } from '../../types/curriculum';
import { ClusterAnatomySim } from './ClusterAnatomySim';
import { DagLineageSim } from './DagLineageSim';
import { CatalystOptimizerSim } from './CatalystOptimizerSim';
import { TungstenCodegenSim } from './TungstenCodegenSim';
import { ShuffleMechanicsSim } from './ShuffleMechanicsSim';
import { PartitionSaltingSim } from './PartitionSaltingSim';
import { JoinStrategiesSim } from './JoinStrategiesSim';
import { AqeRuntimeSim } from './AqeRuntimeSim';
import { MemorySpillSim } from './MemorySpillSim';
import { CachingCheckpointSim } from './CachingCheckpointSim';
import { ArrowUdfSim } from './ArrowUdfSim';
import { WindowFramesSim } from './WindowFramesSim';
import { ParquetPruningSim } from './ParquetPruningSim';
import { StructuredStreamingSim } from './StructuredStreamingSim';

export const SimulatorRegistry: React.FC<{ simulatorId: SimulatorId }> = ({
  simulatorId,
}) => {
  switch (simulatorId) {
    case 'cluster-anatomy':
      return <ClusterAnatomySim />;
    case 'dag-lineage':
      return <DagLineageSim />;
    case 'catalyst-optimizer':
      return <CatalystOptimizerSim />;
    case 'tungsten-codegen':
      return <TungstenCodegenSim />;
    case 'shuffle-mechanics':
      return <ShuffleMechanicsSim />;
    case 'partition-salting':
      return <PartitionSaltingSim />;
    case 'join-strategies':
      return <JoinStrategiesSim />;
    case 'aqe-runtime':
      return <AqeRuntimeSim />;
    case 'memory-spill':
      return <MemorySpillSim />;
    case 'caching-checkpoint':
      return <CachingCheckpointSim />;
    case 'arrow-udf':
      return <ArrowUdfSim />;
    case 'window-frames':
      return <WindowFramesSim />;
    case 'parquet-pruning':
      return <ParquetPruningSim />;
    case 'structured-streaming':
      return <StructuredStreamingSim />;
  }
};
