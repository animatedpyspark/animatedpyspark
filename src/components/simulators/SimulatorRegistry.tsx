import React, { Suspense, lazy } from 'react';
import { SimulatorId } from '../../types/curriculum';
import { SimulatorTelemetryProvider } from '../../context/SimulatorTelemetryContext';

const SparkHistoryOriginSim = lazy(() =>
  import('./SparkHistoryOriginSim').then((m) => ({ default: m.SparkHistoryOriginSim }))
);
const SingleVsDistributedSim = lazy(() =>
  import('./SingleVsDistributedSim').then((m) => ({ default: m.SingleVsDistributedSim }))
);
const RddVsDataFrameSim = lazy(() =>
  import('./RddVsDataFrameSim').then((m) => ({ default: m.RddVsDataFrameSim }))
);
const ClusterAnatomySim = lazy(() =>
  import('./ClusterAnatomySim').then((m) => ({ default: m.ClusterAnatomySim }))
);
const DagLineageSim = lazy(() =>
  import('./DagLineageSim').then((m) => ({ default: m.DagLineageSim }))
);
const SparkConnectSim = lazy(() =>
  import('./SparkConnectSim').then((m) => ({ default: m.SparkConnectSim }))
);
const CatalystOptimizerSim = lazy(() =>
  import('./CatalystOptimizerSim').then((m) => ({ default: m.CatalystOptimizerSim }))
);
const TungstenCodegenSim = lazy(() =>
  import('./TungstenCodegenSim').then((m) => ({ default: m.TungstenCodegenSim }))
);
const ComplexTypesSim = lazy(() =>
  import('./ComplexTypesSim').then((m) => ({ default: m.ComplexTypesSim }))
);
const CatalogTablesSim = lazy(() =>
  import('./CatalogTablesSim').then((m) => ({ default: m.CatalogTablesSim }))
);
const ShuffleMechanicsSim = lazy(() =>
  import('./ShuffleMechanicsSim').then((m) => ({ default: m.ShuffleMechanicsSim }))
);
const PartitionSaltingSim = lazy(() =>
  import('./PartitionSaltingSim').then((m) => ({ default: m.PartitionSaltingSim }))
);
const JoinStrategiesSim = lazy(() =>
  import('./JoinStrategiesSim').then((m) => ({ default: m.JoinStrategiesSim }))
);
const AqeRuntimeSim = lazy(() =>
  import('./AqeRuntimeSim').then((m) => ({ default: m.AqeRuntimeSim }))
);
const MemorySpillSim = lazy(() =>
  import('./MemorySpillSim').then((m) => ({ default: m.MemorySpillSim }))
);
const CachingCheckpointSim = lazy(() =>
  import('./CachingCheckpointSim').then((m) => ({ default: m.CachingCheckpointSim }))
);
const NullLogicSim = lazy(() =>
  import('./NullLogicSim').then((m) => ({ default: m.NullLogicSim }))
);
const ArrowUdfSim = lazy(() =>
  import('./ArrowUdfSim').then((m) => ({ default: m.ArrowUdfSim }))
);
const WindowFramesSim = lazy(() =>
  import('./WindowFramesSim').then((m) => ({ default: m.WindowFramesSim }))
);
const ParquetPruningSim = lazy(() =>
  import('./ParquetPruningSim').then((m) => ({ default: m.ParquetPruningSim }))
);
const LakehouseAcidSim = lazy(() =>
  import('./LakehouseAcidSim').then((m) => ({ default: m.LakehouseAcidSim }))
);
const StructuredStreamingSim = lazy(() =>
  import('./StructuredStreamingSim').then((m) => ({ default: m.StructuredStreamingSim }))
);
const SparkUiAnatomySim = lazy(() =>
  import('./SparkUiAnatomySim').then((m) => ({ default: m.SparkUiAnatomySim }))
);
const SparkUiForensicsSim = lazy(() =>
  import('./SparkUiForensicsSim').then((m) => ({ default: m.SparkUiForensicsSim }))
);
const DataIngestionSim = lazy(() =>
  import('./DataIngestionSim').then((m) => ({ default: m.DataIngestionSim }))
);
const SharedVariablesSim = lazy(() =>
  import('./SharedVariablesSim').then((m) => ({ default: m.SharedVariablesSim }))
);
const ClusterSizing1TbSim = lazy(() =>
  import('./ClusterSizing1TbSim').then((m) => ({ default: m.ClusterSizing1TbSim }))
);
const MllibPipelineSim = lazy(() =>
  import('./MllibPipelineSim').then((m) => ({ default: m.MllibPipelineSim }))
);
const GraphAnalyticsSim = lazy(() =>
  import('./GraphAnalyticsSim').then((m) => ({ default: m.GraphAnalyticsSim }))
);

const SimulatorFallback = () => (
  <div className="flex h-48 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[#080d18] font-mono text-xs text-cyan-400">
    Loading interactive simulator...
  </div>
);

export const SimulatorRegistry: React.FC<{ simulatorId: SimulatorId }> = ({
  simulatorId,
}) => {
  const renderSim = () => {
    switch (simulatorId) {
      case 'what-is-spark-and-history':
        return <SparkHistoryOriginSim />;
      case 'single-vs-distributed':
        return <SingleVsDistributedSim />;
      case 'rdd-vs-dataframe':
        return <RddVsDataFrameSim />;
      case 'cluster-anatomy':
        return <ClusterAnatomySim />;
      case 'dag-lineage':
        return <DagLineageSim />;
      case 'spark-connect':
        return <SparkConnectSim />;
      case 'catalyst-optimizer':
        return <CatalystOptimizerSim />;
      case 'tungsten-codegen':
        return <TungstenCodegenSim />;
      case 'complex-types':
        return <ComplexTypesSim />;
      case 'spark-sql-catalog-tables':
        return <CatalogTablesSim />;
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
      case 'null-logic':
        return <NullLogicSim />;
      case 'arrow-udf':
        return <ArrowUdfSim />;
      case 'window-frames':
        return <WindowFramesSim />;
      case 'parquet-pruning':
        return <ParquetPruningSim />;
      case 'lakehouse-acid':
        return <LakehouseAcidSim />;
      case 'structured-streaming':
        return <StructuredStreamingSim />;
      case 'spark-ui-anatomy':
        return <SparkUiAnatomySim />;
      case 'spark-ui-forensics':
        return <SparkUiForensicsSim />;
      case 'data-ingestion-sources':
        return <DataIngestionSim />;
      case 'shared-variables-rdd':
        return <SharedVariablesSim />;
      case 'databricks-1tb-playbook':
        return <ClusterSizing1TbSim />;
      case 'mllib-pipelines':
        return <MllibPipelineSim />;
      case 'graph-analytics-spark':
        return <GraphAnalyticsSim />;
    }
  };

  return (
    <SimulatorTelemetryProvider simulatorId={simulatorId}>
      <Suspense fallback={<SimulatorFallback />}>{renderSim()}</Suspense>
    </SimulatorTelemetryProvider>
  );
};
