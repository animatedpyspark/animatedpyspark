// Generated from Apache Spark latest official Configuration documentation.
export type OfficialConfMutability =
  | 'Runtime SQL'
  | 'Static SQL'
  | 'JVM / Deploy-Time'
  | 'App / SparkConf'
  | 'Env Variable';

export interface OfficialSparkConfItem {
  key: string;
  section: string;
  defaultVal: string;
  meaning: string;
  sinceVersion: string;
  mutability: OfficialConfMutability;
  deepDiveId?: string;
}

export const OFFICIAL_SPARK_CONF_CATALOG: OfficialSparkConfItem[] = [
  {
    "key": "spark.app.name",
    "section": "Application Properties",
    "defaultVal": "(none)",
    "meaning": "The name of your application. This will appear in the UI and in log data.",
    "sinceVersion": "0.9.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.driver.cores",
    "section": "Application Properties",
    "defaultVal": "1",
    "meaning": "Number of cores to use for the driver process, only in cluster mode.",
    "sinceVersion": "1.3.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.driver.maxResultSize",
    "section": "Application Properties",
    "defaultVal": "1g",
    "meaning": "Limit of total size of serialized results of all partitions for each Spark action (e.g. collect) in bytes. Should be at least 1M, or 0 for unlimited. Jobs will be aborted if the total size is above this limit. Having a high limit may cause out-of-memory errors in driver (depends on spark.driver.memory and memory overhead of objects in JVM). Setting a proper limit can protect the driver from out-of-memory errors.",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-driver-memory"
  },
  {
    "key": "spark.driver.memory",
    "section": "Application Properties",
    "defaultVal": "1g",
    "meaning": "Amount of memory to use for the driver process, i.e. where SparkContext is initialized, in the same format as JVM memory strings with a size unit suffix (\"k\", \"m\", \"g\" or \"t\") (e.g. `512m `,`2g `). Note: In client mode, this config must not be set through the `SparkConf `directly in your application, because the driver JVM has already started at that point. Instead, please set this through the `--driver-memory ` command line option or in your default properties file.",
    "sinceVersion": "1.1.1",
    "mutability": "JVM / Deploy-Time",
    "deepDiveId": "conf-driver-memory"
  },
  {
    "key": "spark.driver.memoryOverhead",
    "section": "Application Properties",
    "defaultVal": "driverMemory * spark.driver.memoryOverheadFactor , with minimum of spark.driver.minMemoryOverhead",
    "meaning": "Amount of non-heap memory to be allocated per driver process in cluster mode, in MiB unless otherwise specified. This is memory that accounts for things like VM overheads, interned strings, other native overheads, etc. This tends to grow with the container size (typically 6-10%). This option is currently supported on YARN and Kubernetes. Note: Non-heap memory includes off-heap memory (when `spark.memory.offHeap.enabled=true `) and memory used by other driver processes (e.g. python process that goes with a PySpark driver) and memory used by other non-driver processes running in the same container. The maximum memory size of container to running driver is determined by the sum of `spark.driver.memoryOverhead `and `spark.driver.memory ` .",
    "sinceVersion": "2.3.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.driver.minMemoryOverhead",
    "section": "Application Properties",
    "defaultVal": "384m",
    "meaning": "The minimum amount of non-heap memory to be allocated per driver process in cluster mode, in MiB unless otherwise specified, if `spark.driver.memoryOverhead ` is not defined. This option is currently supported on YARN and Kubernetes.",
    "sinceVersion": "4.0.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.driver.memoryOverheadFactor",
    "section": "Application Properties",
    "defaultVal": "0.10",
    "meaning": "Fraction of driver memory to be allocated as additional non-heap memory per driver process in cluster mode. This is memory that accounts for things like VM overheads, interned strings, other native overheads, etc. This tends to grow with the container size. This value defaults to 0.10 except for Kubernetes non-JVM jobs, which defaults to 0.40. This is done as non-JVM tasks need more non-JVM heap space and such tasks commonly fail with \"Memory Overhead Exceeded\" errors. This preempts this error with a higher default. This value is ignored if `spark.driver.memoryOverhead ` is set directly.",
    "sinceVersion": "3.3.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.driver.resource.{resourceName}.amount",
    "section": "Application Properties",
    "defaultVal": "0",
    "meaning": "Amount of a particular resource type to use on the driver. If this is used, you must also specify the `spark.driver.resource.{resourceName}.discoveryScript ` for the driver to find the resource on startup.",
    "sinceVersion": "3.0.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.driver.resource.{resourceName}.discoveryScript",
    "section": "Application Properties",
    "defaultVal": "None",
    "meaning": "A script for the driver to run to discover a particular resource type. This should write to STDOUT a JSON string in the format of the ResourceInformation class. This has a name and an array of addresses. For a client-submitted driver, discovery script must assign different resource addresses to this driver comparing to other drivers on the same host.",
    "sinceVersion": "3.0.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.driver.resource.{resourceName}.vendor",
    "section": "Application Properties",
    "defaultVal": "None",
    "meaning": "Vendor of the resources to use for the driver. This option is currently only supported on Kubernetes and is actually both the vendor and domain following the Kubernetes device plugin naming convention. (e.g. For GPUs on Kubernetes this config would be set to nvidia.com or amd.com)",
    "sinceVersion": "3.0.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.resources.discoveryPlugin",
    "section": "Application Properties",
    "defaultVal": "org.apache.spark.resource.ResourceDiscoveryScriptPlugin",
    "meaning": "Comma-separated list of class names implementing org.apache.spark.api.resource.ResourceDiscoveryPlugin to load into the application. This is for advanced users to replace the resource discovery class with a custom implementation. Spark will try each class specified until one of them returns the resource information for that resource. It tries the discovery script last if none of the plugins return information for that resource.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.executor.memory",
    "section": "Application Properties",
    "defaultVal": "1g",
    "meaning": "Amount of memory to use per executor process, in the same format as JVM memory strings with a size unit suffix (\"k\", \"m\", \"g\" or \"t\") (e.g. `512m `,`2g `), and with minimum value `450m ` .",
    "sinceVersion": "0.7.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.executor.pyspark.memory",
    "section": "Application Properties",
    "defaultVal": "Not set",
    "meaning": "The amount of memory to be allocated to PySpark in each executor, in MiB unless otherwise specified. If set, PySpark memory for an executor will be limited to this amount. If not set, Spark will not limit Python's memory use and it is up to the application to avoid exceeding the overhead memory space shared with other non-JVM processes. When PySpark is run in YARN or Kubernetes, this memory is added to executor resource requests. Note: This feature is dependent on Python's `resource ` module; therefore, the behaviors and limitations are inherited. For instance, Windows does not support resource limiting and actual resource is not limited on MacOS.",
    "sinceVersion": "2.4.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.executor.memoryOverhead",
    "section": "Application Properties",
    "defaultVal": "executorMemory * spark.executor.memoryOverheadFactor , with minimum of spark.executor.minMemoryOverhead",
    "meaning": "Amount of additional memory to be allocated per executor process, in MiB unless otherwise specified. This is memory that accounts for things like VM overheads, interned strings, other native overheads, etc. This tends to grow with the executor size (typically 6-10%). This option is currently supported on YARN and Kubernetes. Note: Additional memory includes PySpark executor memory (when `spark.executor.pyspark.memory `is not configured) and memory used by other non-executor processes running in the same container. The maximum memory size of container to running executor is determined by the sum of `spark.executor.memoryOverhead `,`spark.executor.memory `,`spark.memory.offHeap.size `and `spark.executor.pyspark.memory ` .",
    "sinceVersion": "2.3.0",
    "mutability": "JVM / Deploy-Time",
    "deepDiveId": "conf-executor-overhead"
  },
  {
    "key": "spark.executor.minMemoryOverhead",
    "section": "Application Properties",
    "defaultVal": "384m",
    "meaning": "The minimum amount of non-heap memory to be allocated per executor process, in MiB unless otherwise specified, if `spark.executor.memoryOverhead ` is not defined. This option is currently supported on YARN and Kubernetes.",
    "sinceVersion": "4.0.0",
    "mutability": "JVM / Deploy-Time",
    "deepDiveId": "conf-executor-overhead"
  },
  {
    "key": "spark.executor.memoryOverheadFactor",
    "section": "Application Properties",
    "defaultVal": "0.10",
    "meaning": "Fraction of executor memory to be allocated as additional non-heap memory per executor process. This is memory that accounts for things like VM overheads, interned strings, other native overheads, etc. This tends to grow with the container size. This value defaults to 0.10 except for Kubernetes non-JVM jobs, which defaults to 0.40. This is done as non-JVM tasks need more non-JVM heap space and such tasks commonly fail with \"Memory Overhead Exceeded\" errors. This preempts this error with a higher default. This value is ignored if `spark.executor.memoryOverhead ` is set directly.",
    "sinceVersion": "3.3.0",
    "mutability": "JVM / Deploy-Time",
    "deepDiveId": "conf-executor-overhead"
  },
  {
    "key": "spark.executor.resource.{resourceName}.amount",
    "section": "Application Properties",
    "defaultVal": "0",
    "meaning": "Amount of a particular resource type to use per executor process. If this is used, you must also specify the `spark.executor.resource.{resourceName}.discoveryScript ` for the executor to find the resource on startup.",
    "sinceVersion": "3.0.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.executor.resource.{resourceName}.discoveryScript",
    "section": "Application Properties",
    "defaultVal": "None",
    "meaning": "A script for the executor to run to discover a particular resource type. This should write to STDOUT a JSON string in the format of the ResourceInformation class. This has a name and an array of addresses.",
    "sinceVersion": "3.0.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.executor.resource.{resourceName}.vendor",
    "section": "Application Properties",
    "defaultVal": "None",
    "meaning": "Vendor of the resources to use for the executors. This option is currently only supported on Kubernetes and is actually both the vendor and domain following the Kubernetes device plugin naming convention. (e.g. For GPUs on Kubernetes this config would be set to nvidia.com or amd.com)",
    "sinceVersion": "3.0.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.extraListeners",
    "section": "Application Properties",
    "defaultVal": "(none)",
    "meaning": "A comma-separated list of classes that implement `SparkListener ` ; when initializing SparkContext, instances of these classes will be created and registered with Spark's listener bus. If a class has a single-argument constructor that accepts a SparkConf, that constructor will be called; otherwise, a zero-argument constructor will be called. If no valid constructor can be found, the SparkContext creation will fail with an exception.",
    "sinceVersion": "1.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.local.dir",
    "section": "Application Properties",
    "defaultVal": "/tmp",
    "meaning": "Directory to use for \"scratch\" space in Spark, including map output files and RDDs that get stored on disk. This should be on a fast, local disk in your system. It can also be a comma-separated list of multiple directories on different disks. Note: This will be overridden by SPARK_LOCAL_DIRS (Standalone) or LOCAL_DIRS (YARN) environment variables set by the cluster manager.",
    "sinceVersion": "0.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.logConf",
    "section": "Application Properties",
    "defaultVal": "false",
    "meaning": "Logs the effective SparkConf as INFO when a SparkContext is started.",
    "sinceVersion": "0.9.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.master",
    "section": "Application Properties",
    "defaultVal": "(none)",
    "meaning": "The cluster manager to connect to. See the list of allowed master URL's .",
    "sinceVersion": "0.9.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.submit.deployMode",
    "section": "Application Properties",
    "defaultVal": "client",
    "meaning": "The deploy mode of Spark driver program, either \"client\" or \"cluster\", Which means to launch driver program locally (\"client\") or remotely (\"cluster\") on one of the nodes inside the cluster.",
    "sinceVersion": "1.5.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.log.callerContext",
    "section": "Application Properties",
    "defaultVal": "(none)",
    "meaning": "Application information that will be written into Yarn RM log/HDFS audit log when running on Yarn/HDFS. Its length depends on the Hadoop configuration `hadoop.caller.context.max.size ` . It should be concise, and typically can have up to 50 characters.",
    "sinceVersion": "2.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.log.level",
    "section": "Application Properties",
    "defaultVal": "(none)",
    "meaning": "When set, overrides any user-defined log settings as if calling `SparkContext.setLogLevel()` at Spark startup. Valid log levels include: \"ALL\", \"DEBUG\", \"ERROR\", \"FATAL\", \"INFO\", \"OFF\", \"TRACE\", \"WARN\".",
    "sinceVersion": "3.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.driver.supervise",
    "section": "Application Properties",
    "defaultVal": "false",
    "meaning": "If true, restarts the driver automatically if it fails with a non-zero exit status. Only has effect in Spark standalone mode.",
    "sinceVersion": "1.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.driver.timeout",
    "section": "Application Properties",
    "defaultVal": "0min",
    "meaning": "A timeout for Spark driver in minutes. 0 means infinite. For the positive time value, terminate the driver with the exit code 124 if it runs after timeout duration. To use, it's required to set `spark.plugins `with `org.apache.spark.deploy.DriverTimeoutPlugin ` .",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.driver.log.localDir",
    "section": "Application Properties",
    "defaultVal": "(none)",
    "meaning": "Specifies a local directory to write driver logs and enable Driver Log UI Tab.",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.driver.log.dfsDir",
    "section": "Application Properties",
    "defaultVal": "(none)",
    "meaning": "Base directory in which Spark driver logs are synced, if `spark.driver.log.persistToDfs.enabled `is true. Within this base directory, each application logs the driver logs to an application specific file. Users may want to set this to a unified location like an HDFS directory so driver log files can be persisted for later usage. This directory should allow any Spark user to read/write files and the Spark History Server user to delete files. Additionally, older logs from this directory are cleaned by the Spark History Server if `spark.history.fs.driverlog.cleaner.enabled `is true and, if they are older than max age configured by setting `spark.history.fs.driverlog.cleaner.maxAge ` .",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.driver.log.persistToDfs.enabled",
    "section": "Application Properties",
    "defaultVal": "false",
    "meaning": "If true, spark application running in client mode will write driver logs to a persistent storage, configured in `spark.driver.log.dfsDir `. If `spark.driver.log.dfsDir `is not configured, driver logs will not be persisted. Additionally, enable the cleaner by setting `spark.history.fs.driverlog.cleaner.enabled ` to true in Spark History Server .",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.driver.log.layout",
    "section": "Application Properties",
    "defaultVal": "%d{yy/MM/dd HH:mm:ss.SSS} %t %p %c{1}: %m%n%ex",
    "meaning": "The layout for the driver logs that are synced to `spark.driver.log.localDir `and `spark.driver.log.dfsDir ` . If this is not configured, it uses the layout for the first appender defined in log4j2.properties. If that is also not configured, driver logs use the default layout.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.driver.log.allowErasureCoding",
    "section": "Application Properties",
    "defaultVal": "false",
    "meaning": "Whether to allow driver logs to use erasure coding. On HDFS, erasure coded files will not update as quickly as regular replicated files, so they make take longer to reflect changes written by the application. Note that even if this is true, Spark will still not force the file to use erasure coding, it will simply use file system defaults.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.driver.log.redirectConsoleOutputs",
    "section": "Application Properties",
    "defaultVal": "stdout,stderr",
    "meaning": "Comma-separated list of the console output kind for driver that needs to redirect to logging system. Supported values are `stdout `, `stderr `. It only takes affect when `spark.plugins `is configured with `org.apache.spark.deploy.RedirectConsolePlugin `.",
    "sinceVersion": "4.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.decommission.enabled",
    "section": "Application Properties",
    "defaultVal": "false",
    "meaning": "When decommission enabled, Spark will try its best to shut down the executor gracefully. Spark will try to migrate all the RDD blocks (controlled by `spark.storage.decommission.rddBlocks.enabled `) and shuffle blocks (controlled by `spark.storage.decommission.shuffleBlocks.enabled `) from the decommissioning executor to a remote executor when `spark.storage.decommission.enabled `is enabled. With decommission enabled, Spark will also decommission an executor instead of killing when `spark.dynamicAllocation.enabled ` enabled.",
    "sinceVersion": "3.1.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-decommission"
  },
  {
    "key": "spark.executor.decommission.killInterval",
    "section": "Application Properties",
    "defaultVal": "(none)",
    "meaning": "Duration after which a decommissioned executor will be killed forcefully by an outside (e.g. non-spark) service.",
    "sinceVersion": "3.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.executor.decommission.forceKillTimeout",
    "section": "Application Properties",
    "defaultVal": "(none)",
    "meaning": "Duration after which a Spark will force a decommissioning executor to exit. This should be set to a high value in most situations as low values will prevent block migrations from having enough time to complete.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-decommission"
  },
  {
    "key": "spark.executor.decommission.signal",
    "section": "Application Properties",
    "defaultVal": "PWR",
    "meaning": "The signal that used to trigger the executor to start decommission.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.executor.maxNumFailures",
    "section": "Application Properties",
    "defaultVal": "numExecutors * 2, with minimum of 3",
    "meaning": "The maximum number of executor failures before failing the application. This configuration only takes effect on YARN and Kubernetes.",
    "sinceVersion": "3.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.executor.failuresValidityInterval",
    "section": "Application Properties",
    "defaultVal": "(none)",
    "meaning": "Interval after which executor failures will be considered independent and not accumulate towards the attempt count. This configuration only takes effect on YARN and Kubernetes.",
    "sinceVersion": "3.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.driver.extraClassPath",
    "section": "Runtime Environment",
    "defaultVal": "(none)",
    "meaning": "Extra classpath entries to prepend to the classpath of the driver. Note: In client mode, this config must not be set through the `SparkConf `directly in your application, because the driver JVM has already started at that point. Instead, please set this through the `--driver-class-path ` command line option or in your default properties file.",
    "sinceVersion": "1.0.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.driver.defaultJavaOptions",
    "section": "Runtime Environment",
    "defaultVal": "(none)",
    "meaning": "A string of default JVM options to prepend to `spark.driver.extraJavaOptions `. This is intended to be set by administrators. For instance, GC settings or other logging. Note that it is illegal to set maximum heap size (-Xmx) settings with this option. Maximum heap size settings can be set with `spark.driver.memory `in the cluster mode and through the `--driver-memory `command line option in the client mode. Note: In client mode, this config must not be set through the `SparkConf `directly in your application, because the driver JVM has already started at that point. Instead, please set this through the `--driver-java-options ` command line option or in your default properties file.",
    "sinceVersion": "3.0.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.driver.extraJavaOptions",
    "section": "Runtime Environment",
    "defaultVal": "(none)",
    "meaning": "A string of extra JVM options to pass to the driver. This is intended to be set by users. For instance, GC settings or other logging. Note that it is illegal to set maximum heap size (-Xmx) settings with this option. Maximum heap size settings can be set with `spark.driver.memory `in the cluster mode and through the `--driver-memory `command line option in the client mode. Note: In client mode, this config must not be set through the `SparkConf `directly in your application, because the driver JVM has already started at that point. Instead, please set this through the `--driver-java-options `command line option or in your default properties file.`spark.driver.defaultJavaOptions ` will be prepended to this configuration.",
    "sinceVersion": "1.0.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.driver.extraLibraryPath",
    "section": "Runtime Environment",
    "defaultVal": "(none)",
    "meaning": "Set a special library path to use when launching the driver JVM. Note: In client mode, this config must not be set through the `SparkConf `directly in your application, because the driver JVM has already started at that point. Instead, please set this through the `--driver-library-path ` command line option or in your default properties file.",
    "sinceVersion": "1.0.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.driver.userClassPathFirst",
    "section": "Runtime Environment",
    "defaultVal": "false",
    "meaning": "(Experimental) Whether to give user-added jars precedence over Spark's own jars when loading classes in the driver. This feature can be used to mitigate conflicts between Spark's dependencies and user dependencies. It is currently an experimental feature. This is used in cluster mode only.",
    "sinceVersion": "1.3.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.executor.extraClassPath",
    "section": "Runtime Environment",
    "defaultVal": "(none)",
    "meaning": "Extra classpath entries to prepend to the classpath of executors. This exists primarily for backwards-compatibility with older versions of Spark. Users typically should not need to set this option.",
    "sinceVersion": "1.0.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.executor.defaultJavaOptions",
    "section": "Runtime Environment",
    "defaultVal": "(none)",
    "meaning": "A string of default JVM options to prepend to `spark.executor.extraJavaOptions `. This is intended to be set by administrators. For instance, GC settings or other logging. Note that it is illegal to set Spark properties or maximum heap size (-Xmx) settings with this option. Spark properties should be set using a SparkConf object or the spark-defaults.conf file used with the spark-submit script. Maximum heap size settings can be set with spark.executor.memory. The following symbols, if present will be interpolated: will be replaced by application ID and will be replaced by executor ID. For example, to enable verbose gc logging to a file named for the executor ID of the app in /tmp, pass a 'value' of:`-verbose:gc -Xloggc:/tmp/-.gc `",
    "sinceVersion": "3.0.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.executor.extraJavaOptions",
    "section": "Runtime Environment",
    "defaultVal": "(none)",
    "meaning": "A string of extra JVM options to pass to executors. This is intended to be set by users. For instance, GC settings or other logging. Note that it is illegal to set Spark properties or maximum heap size (-Xmx) settings with this option. Spark properties should be set using a SparkConf object or the spark-defaults.conf file used with the spark-submit script. Maximum heap size settings can be set with spark.executor.memory. The following symbols, if present will be interpolated: will be replaced by application ID and will be replaced by executor ID. For example, to enable verbose gc logging to a file named for the executor ID of the app in /tmp, pass a 'value' of: `-verbose:gc -Xloggc:/tmp/-.gc ` `spark.executor.defaultJavaOptions ` will be prepended to this configuration.",
    "sinceVersion": "1.0.0",
    "mutability": "JVM / Deploy-Time",
    "deepDiveId": "conf-g1gc-oops"
  },
  {
    "key": "spark.executor.extraLibraryPath",
    "section": "Runtime Environment",
    "defaultVal": "(none)",
    "meaning": "Set a special library path to use when launching executor JVM's.",
    "sinceVersion": "1.0.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.executor.logs.rolling.maxRetainedFiles",
    "section": "Runtime Environment",
    "defaultVal": "-1",
    "meaning": "Sets the number of latest rolling log files that are going to be retained by the system. Older log files will be deleted. Disabled by default.",
    "sinceVersion": "1.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.executor.logs.rolling.enableCompression",
    "section": "Runtime Environment",
    "defaultVal": "false",
    "meaning": "Enable executor log compression. If it is enabled, the rolled executor logs will be compressed. Disabled by default.",
    "sinceVersion": "2.0.2",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.executor.logs.rolling.maxSize",
    "section": "Runtime Environment",
    "defaultVal": "1024 * 1024",
    "meaning": "Set the max size of the file in bytes by which the executor logs will be rolled over. Rolling is disabled by default. See `spark.executor.logs.rolling.maxRetainedFiles ` for automatic cleaning of old logs.",
    "sinceVersion": "1.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.executor.logs.rolling.strategy",
    "section": "Runtime Environment",
    "defaultVal": "\"\" (disabled)",
    "meaning": "Set the strategy of rolling of executor logs. By default it is disabled. It can be set to \"time\" (time-based rolling) or \"size\" (size-based rolling) or \"\" (disabled). For \"time\", use `spark.executor.logs.rolling.time.interval `to set the rolling interval. For \"size\", use `spark.executor.logs.rolling.maxSize ` to set the maximum file size for rolling.",
    "sinceVersion": "1.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.executor.logs.rolling.time.interval",
    "section": "Runtime Environment",
    "defaultVal": "daily",
    "meaning": "Set the time interval by which the executor logs will be rolled over. Rolling is disabled by default. Valid values are `daily `,`hourly `,`minutely `or any interval in seconds. See `spark.executor.logs.rolling.maxRetainedFiles ` for automatic cleaning of old logs.",
    "sinceVersion": "1.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.executor.logs.redirectConsoleOutputs",
    "section": "Runtime Environment",
    "defaultVal": "stdout,stderr",
    "meaning": "Comma-separated list of the console output kind for executor that needs to redirect to logging system. Supported values are `stdout `, `stderr `. It only takes affect when `spark.plugins `is configured with `org.apache.spark.deploy.RedirectConsolePlugin `.",
    "sinceVersion": "4.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.executor.userClassPathFirst",
    "section": "Runtime Environment",
    "defaultVal": "false",
    "meaning": "(Experimental) Same functionality as `spark.driver.userClassPathFirst ` , but applied to executor instances.",
    "sinceVersion": "1.3.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.executorEnv.[EnvironmentVariableName]",
    "section": "Runtime Environment",
    "defaultVal": "(none)",
    "meaning": "Add the environment variable specified by `EnvironmentVariableName ` to the Executor process. The user can specify multiple of these to set multiple environment variables.",
    "sinceVersion": "0.9.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.redaction.regex",
    "section": "Runtime Environment",
    "defaultVal": "(?i)secret|password|token|access[.]?key|credential",
    "meaning": "Regex to decide which Spark configuration properties and environment variables in driver and executor environments contain sensitive information. When this regex matches a property key or value, the value is redacted from the environment UI and various logs like YARN and event logs.",
    "sinceVersion": "2.1.2",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.redaction.string.regex",
    "section": "Runtime Environment",
    "defaultVal": "(none)",
    "meaning": "Regex to decide which parts of strings produced by Spark contain sensitive information. When this regex matches a string part, that string part is replaced by a dummy value. This is currently used to redact the output of SQL explain commands and the exit exception annotation on Kubernetes.",
    "sinceVersion": "2.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.python.profile",
    "section": "Runtime Environment",
    "defaultVal": "false",
    "meaning": "Enable profiling in Python worker, the profile result will show up by `sc.show_profiles()`, or it will be displayed before the driver exits. It also can be dumped into disk by `sc.dump_profiles(path)`. If some of the profile results had been displayed manually, they will not be displayed automatically before driver exiting. By default the `pyspark.profiler.BasicProfiler `will be used, but this can be overridden by passing a profiler class in as a parameter to the `SparkContext ` constructor.",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.python.profile.dump",
    "section": "Runtime Environment",
    "defaultVal": "(none)",
    "meaning": "The directory which is used to dump the profile result before driver exiting. The results will be dumped as separated file for each RDD. They can be loaded by `pstats.Stats()` . If this is specified, the profile result will not be displayed automatically.",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.python.worker.memory",
    "section": "Runtime Environment",
    "defaultVal": "512m",
    "meaning": "Amount of memory to use per python worker process during aggregation, in the same format as JVM memory strings with a size unit suffix (\"k\", \"m\", \"g\" or \"t\") (e.g. `512m `,`2g ` ). If the memory used during aggregation goes above this amount, it will spill the data into disks.",
    "sinceVersion": "1.1.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-pyspark-worker"
  },
  {
    "key": "spark.python.worker.reuse",
    "section": "Runtime Environment",
    "defaultVal": "true",
    "meaning": "Reuse Python worker or not. If yes, it will use a fixed number of Python workers, does not need to fork() a Python process for every task. It will be very useful if there is a large broadcast, then the broadcast will not need to be transferred from JVM to Python worker for every task.",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-pyspark-worker"
  },
  {
    "key": "spark.python.factory.idleWorkerMaxPoolSize",
    "section": "Runtime Environment",
    "defaultVal": "(none)",
    "meaning": "Maximum number of idle Python workers to keep. If unset, the number is unbounded. If set to a positive integer N, at most N idle workers are retained; least-recently used workers are evicted first.",
    "sinceVersion": "4.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.python.worker.killOnIdleTimeout",
    "section": "Runtime Environment",
    "defaultVal": "false",
    "meaning": "Whether Spark should terminate the Python worker process when the idle timeout (as defined by `spark.python.worker.idleTimeoutSeconds ` ) is reached. If enabled, Spark will terminate the Python worker process in addition to logging the status.",
    "sinceVersion": "4.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.python.worker.tracebackDumpIntervalSeconds",
    "section": "Runtime Environment",
    "defaultVal": "0",
    "meaning": "The interval (in seconds) for Python workers to dump their tracebacks. If it's positive, the Python worker will periodically dump the traceback into its `stderr `. The default is `0 ` that means it is disabled.",
    "sinceVersion": "4.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.python.unix.domain.socket.enabled",
    "section": "Runtime Environment",
    "defaultVal": "false",
    "meaning": "When set to true, the Python driver uses a Unix domain socket for operations like creating or collecting a DataFrame from local data, using accumulators, and executing Python functions with PySpark such as Python UDFs. This configuration only applies to Spark Classic and Spark Connect server.",
    "sinceVersion": "4.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.files",
    "section": "Runtime Environment",
    "defaultVal": "",
    "meaning": "Comma-separated list of files to be placed in the working directory of each executor. Globs are allowed.",
    "sinceVersion": "1.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.submit.pyFiles",
    "section": "Runtime Environment",
    "defaultVal": "",
    "meaning": "Comma-separated list of .zip, .egg, or .py files to place on the PYTHONPATH for Python apps. Globs are allowed.",
    "sinceVersion": "1.0.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.submit.callSystemExitOnMainExit",
    "section": "Runtime Environment",
    "defaultVal": "false",
    "meaning": "If true, SparkSubmit will call System.exit() to initiate JVM shutdown once the user's main method has exited. This can be useful in cases where non-daemon JVM threads might otherwise prevent the JVM from shutting down on its own.",
    "sinceVersion": "4.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.jars",
    "section": "Runtime Environment",
    "defaultVal": "",
    "meaning": "Comma-separated list of jars to include on the driver and executor classpaths. Globs are allowed.",
    "sinceVersion": "0.9.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.jars.packages",
    "section": "Runtime Environment",
    "defaultVal": "",
    "meaning": "Comma-separated list of Maven coordinates of jars to include on the driver and executor classpaths. The coordinates should be groupId:artifactId:version. If `spark.jars.ivySettings `is given artifacts will be resolved according to the configuration in the file, otherwise artifacts will be searched for in the local maven repo, then maven central and finally any additional remote repositories given by the command-line option `--repositories ` . For more details, see Advanced Dependency Management .",
    "sinceVersion": "1.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.jars.excludes",
    "section": "Runtime Environment",
    "defaultVal": "",
    "meaning": "Comma-separated list of groupId:artifactId, to exclude while resolving the dependencies provided in `spark.jars.packages ` to avoid dependency conflicts.",
    "sinceVersion": "1.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.jars.ivy",
    "section": "Runtime Environment",
    "defaultVal": "",
    "meaning": "Path to specify the Ivy user directory, used for the local Ivy cache and package files from `spark.jars.packages `. This will override the Ivy property `ivy.default.ivy.user.dir ` which defaults to ~/.ivy2.",
    "sinceVersion": "1.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.jars.ivySettings",
    "section": "Runtime Environment",
    "defaultVal": "",
    "meaning": "Path to an Ivy settings file to customize resolution of jars specified using `spark.jars.packages `instead of the built-in defaults, such as maven central. Additional repositories given by the command-line option `--repositories `or `spark.jars.repositories `will also be included. Useful for allowing Spark to resolve artifacts from behind a firewall e.g. via an in-house artifact server like Artifactory. Details on the settings file format can be found at Settings Files . Only paths with `file://`scheme are supported. Paths without a scheme are assumed to have a `file://`scheme. When running in YARN cluster mode, this file will also be localized to the remote driver for dependency resolution within `SparkContext#addJar `",
    "sinceVersion": "2.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.jars.repositories",
    "section": "Runtime Environment",
    "defaultVal": "",
    "meaning": "Comma-separated list of additional remote repositories to search for the maven coordinates given with `--packages `or `spark.jars.packages ` .",
    "sinceVersion": "2.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.archives",
    "section": "Runtime Environment",
    "defaultVal": "",
    "meaning": "Comma-separated list of archives to be extracted into the working directory of each executor. .jar, .tar.gz, .tgz and .zip are supported. You can specify the directory name to unpack via adding `#`after the file name to unpack, for example,`file.zip#directory ` . This configuration is experimental.",
    "sinceVersion": "3.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.pyspark.driver.python",
    "section": "Runtime Environment",
    "defaultVal": "",
    "meaning": "Python binary executable to use for PySpark in driver. (default is `spark.pyspark.python ` )",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-pyspark-worker"
  },
  {
    "key": "spark.pyspark.python",
    "section": "Runtime Environment",
    "defaultVal": "",
    "meaning": "Python binary executable to use for PySpark in both driver and executors.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-pyspark-worker"
  },
  {
    "key": "spark.reducer.maxSizeInFlight",
    "section": "Shuffle Behavior",
    "defaultVal": "48m",
    "meaning": "Maximum size of map outputs to fetch simultaneously from each reduce task, in MiB unless otherwise specified. Since each output requires us to create a buffer to receive it, this represents a fixed memory overhead per reduce task, so keep it small unless you have a large amount of memory.",
    "sinceVersion": "1.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.reducer.maxReqsInFlight",
    "section": "Shuffle Behavior",
    "defaultVal": "Int.MaxValue",
    "meaning": "This configuration limits the number of remote requests to fetch blocks at any given point. When the number of hosts in the cluster increase, it might lead to very large number of inbound connections to one or more nodes, causing the workers to fail under load. By allowing it to limit the number of fetch requests, this scenario can be mitigated.",
    "sinceVersion": "2.0.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-reducer-in-flight"
  },
  {
    "key": "spark.reducer.maxBlocksInFlightPerAddress",
    "section": "Shuffle Behavior",
    "defaultVal": "Int.MaxValue",
    "meaning": "This configuration limits the number of remote blocks being fetched per reduce task from a given host port. When a large number of blocks are being requested from a given address in a single fetch or simultaneously, this could crash the serving executor or Node Manager. This is especially useful to reduce the load on the Node Manager when external shuffle is enabled. You can mitigate this issue by setting it to a lower value.",
    "sinceVersion": "2.2.1",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-reducer-in-flight"
  },
  {
    "key": "spark.shuffle.compress",
    "section": "Shuffle Behavior",
    "defaultVal": "true",
    "meaning": "Whether to compress map output files. Generally a good idea. Compression will use `spark.io.compression.codec ` .",
    "sinceVersion": "0.6.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.file.buffer",
    "section": "Shuffle Behavior",
    "defaultVal": "32k",
    "meaning": "Size of the in-memory buffer for each shuffle file output stream, in KiB unless otherwise specified. These buffers reduce the number of disk seeks and system calls made in creating intermediate shuffle files.",
    "sinceVersion": "1.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.file.merge.buffer",
    "section": "Shuffle Behavior",
    "defaultVal": "32k",
    "meaning": "Size of the in-memory buffer for each shuffle file input stream, in KiB unless otherwise specified. These buffers use off-heap buffers and are related to the number of files in the shuffle file. Too large buffers should be avoided.",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.unsafe.file.output.buffer",
    "section": "Shuffle Behavior",
    "defaultVal": "32k",
    "meaning": "Deprecated since Spark 4.0, please use `spark.shuffle.localDisk.file.output.buffer ` .",
    "sinceVersion": "2.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.localDisk.file.output.buffer",
    "section": "Shuffle Behavior",
    "defaultVal": "32k",
    "meaning": "The file system for this buffer size after each partition is written in all local disk shuffle writers. In KiB unless otherwise specified.",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.spill.diskWriteBufferSize",
    "section": "Shuffle Behavior",
    "defaultVal": "1024 * 1024",
    "meaning": "The buffer size, in bytes, to use when writing the sorted records to an on-disk file.",
    "sinceVersion": "2.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.io.maxRetries",
    "section": "Shuffle Behavior",
    "defaultVal": "3",
    "meaning": "(Netty only) Fetches that fail due to IO-related exceptions are automatically retried if this is set to a non-zero value. This retry logic helps stabilize large shuffles in the face of long GC pauses or transient network connectivity issues.",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-reducer-in-flight"
  },
  {
    "key": "spark.shuffle.io.numConnectionsPerPeer",
    "section": "Shuffle Behavior",
    "defaultVal": "1",
    "meaning": "(Netty only) Connections between hosts are reused in order to reduce connection buildup for large clusters. For clusters with many hard disks and few hosts, this may result in insufficient concurrency to saturate all disks, and so users may consider increasing this value.",
    "sinceVersion": "1.2.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.io.preferDirectBufs",
    "section": "Shuffle Behavior",
    "defaultVal": "true",
    "meaning": "(Netty only) Off-heap buffers are used to reduce garbage collection during shuffle and cache block transfer. For environments where off-heap memory is tightly limited, users may wish to turn this off to force all allocations from Netty to be on-heap.",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.io.retryWait",
    "section": "Shuffle Behavior",
    "defaultVal": "5s",
    "meaning": "(Netty only) How long to wait between retries of fetches. The maximum delay caused by retrying is 15 seconds by default, calculated as `maxRetries * retryWait ` .",
    "sinceVersion": "1.2.1",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-reducer-in-flight"
  },
  {
    "key": "spark.shuffle.io.backLog",
    "section": "Shuffle Behavior",
    "defaultVal": "-1",
    "meaning": "Length of the accept queue for the shuffle service. For large applications, this value may need to be increased, so that incoming connections are not dropped if the service cannot keep up with a large number of connections arriving in a short period of time. This needs to be configured wherever the shuffle service itself is running, which may be outside of the application (see `spark.shuffle.service.enabled `option below). If set below 1, will fallback to OS default defined by Netty's `io.netty.util.NetUtil#SOMAXCONN ` .",
    "sinceVersion": "1.1.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.io.connectionTimeout",
    "section": "Shuffle Behavior",
    "defaultVal": "value of spark.network.timeout",
    "meaning": "Timeout for the established connections between shuffle servers and clients to be marked as idled and closed if there are still outstanding fetch requests but no traffic no the channel for at least `connectionTimeout ` .",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.io.connectionCreationTimeout",
    "section": "Shuffle Behavior",
    "defaultVal": "value of spark.shuffle.io.connectionTimeout",
    "meaning": "Timeout for establishing a connection between the shuffle servers and clients.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.service.enabled",
    "section": "Shuffle Behavior",
    "defaultVal": "false",
    "meaning": "Enables the external shuffle service. This service preserves the shuffle files written by executors e.g. so that executors can be safely removed, or so that shuffle fetches can continue in the event of executor failure. The external shuffle service must be set up in order to enable it. See dynamic allocation configuration and setup documentation for more information.",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.service.port",
    "section": "Shuffle Behavior",
    "defaultVal": "7337",
    "meaning": "Port on which the external shuffle service will run.",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.service.name",
    "section": "Shuffle Behavior",
    "defaultVal": "spark_shuffle",
    "meaning": "The configured name of the Spark shuffle service the client should communicate with. This must match the name used to configure the Shuffle within the YARN NodeManager configuration ( `yarn.nodemanager.aux-services `). Only takes effect when `spark.shuffle.service.enabled ` is set to true.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.service.index.cache.size",
    "section": "Shuffle Behavior",
    "defaultVal": "100m",
    "meaning": "Cache entries limited to the specified memory footprint, in bytes unless otherwise specified.",
    "sinceVersion": "2.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.service.removeShuffle",
    "section": "Shuffle Behavior",
    "defaultVal": "true",
    "meaning": "Whether to use the ExternalShuffleService for deleting shuffle blocks for deallocated executors when the shuffle is no longer needed. Without this enabled, shuffle data on executors that are deallocated will remain on disk until the application ends.",
    "sinceVersion": "3.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.maxChunksBeingTransferred",
    "section": "Shuffle Behavior",
    "defaultVal": "Long.MAX_VALUE",
    "meaning": "The max number of chunks allowed to be transferred at the same time on shuffle service. Note that new incoming connections will be closed when the max number is hit. The client will retry according to the shuffle retry configs (see `spark.shuffle.io.maxRetries `and `spark.shuffle.io.retryWait ` ), if those limits are reached the task will fail with fetch failure.",
    "sinceVersion": "2.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.sort.bypassMergeThreshold",
    "section": "Shuffle Behavior",
    "defaultVal": "200",
    "meaning": "(Advanced) In the sort-based shuffle manager, avoid merge-sorting data if there is no map-side aggregation and there are at most this many reduce partitions.",
    "sinceVersion": "1.1.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.sort.io.plugin.class",
    "section": "Shuffle Behavior",
    "defaultVal": "org.apache.spark.shuffle.sort.io.LocalDiskShuffleDataIO",
    "meaning": "Name of the class to use for shuffle IO.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.spill.compress",
    "section": "Shuffle Behavior",
    "defaultVal": "true",
    "meaning": "Whether to compress data spilled during shuffles. Compression will use `spark.io.compression.codec ` .",
    "sinceVersion": "0.9.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.accurateBlockThreshold",
    "section": "Shuffle Behavior",
    "defaultVal": "100 * 1024 * 1024",
    "meaning": "Threshold in bytes above which the size of shuffle blocks in HighlyCompressedMapStatus is accurately recorded. This helps to prevent OOM by avoiding underestimating shuffle block size when fetch shuffle blocks.",
    "sinceVersion": "2.2.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.accurateBlockSkewedFactor",
    "section": "Shuffle Behavior",
    "defaultVal": "-1.0",
    "meaning": "A shuffle block is considered as skewed and will be accurately recorded in `HighlyCompressedMapStatus `if its size is larger than this factor multiplying the median shuffle block size or `spark.shuffle.accurateBlockThreshold `. It is recommended to set this parameter to be the same as `spark.sql.adaptive.skewJoin.skewedPartitionFactor ` . Set to -1.0 to disable this feature by default.",
    "sinceVersion": "3.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.registration.timeout",
    "section": "Shuffle Behavior",
    "defaultVal": "5000",
    "meaning": "Timeout in milliseconds for registration to the external shuffle service.",
    "sinceVersion": "2.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.registration.maxAttempts",
    "section": "Shuffle Behavior",
    "defaultVal": "3",
    "meaning": "When we fail to register to the external shuffle service, we will retry for maxAttempts times.",
    "sinceVersion": "2.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.reduceLocality.enabled",
    "section": "Shuffle Behavior",
    "defaultVal": "true",
    "meaning": "Whether to compute locality preferences for reduce tasks.",
    "sinceVersion": "1.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.mapOutput.minSizeForBroadcast",
    "section": "Shuffle Behavior",
    "defaultVal": "512k",
    "meaning": "The size at which we use Broadcast to send the map output statuses to the executors.",
    "sinceVersion": "2.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.detectCorrupt",
    "section": "Shuffle Behavior",
    "defaultVal": "true",
    "meaning": "Whether to detect any corruption in fetched blocks.",
    "sinceVersion": "2.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.detectCorrupt.useExtraMemory",
    "section": "Shuffle Behavior",
    "defaultVal": "false",
    "meaning": "If enabled, part of a compressed/encrypted stream will be de-compressed/de-crypted by using extra memory to detect early corruption. Any IOException thrown will cause the task to be retried once and if it fails again with same exception, then FetchFailedException will be thrown to retry previous stage.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.useOldFetchProtocol",
    "section": "Shuffle Behavior",
    "defaultVal": "false",
    "meaning": "Whether to use the old protocol while doing the shuffle block fetching. It is only enabled while we need the compatibility in the scenario of new Spark version job fetching shuffle blocks from old version external shuffle service.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.readHostLocalDisk",
    "section": "Shuffle Behavior",
    "defaultVal": "true",
    "meaning": "If enabled (and `spark.shuffle.useOldFetchProtocol ` is disabled, shuffle blocks requested from those block managers which are running on the same host are read from the disk directly instead of being fetched as remote blocks over the network.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.files.io.connectionTimeout",
    "section": "Shuffle Behavior",
    "defaultVal": "value of spark.network.timeout",
    "meaning": "Timeout for the established connections for fetching files in Spark RPC environments to be marked as idled and closed if there are still outstanding files being downloaded but no traffic no the channel for at least `connectionTimeout ` .",
    "sinceVersion": "1.6.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.files.io.connectionCreationTimeout",
    "section": "Shuffle Behavior",
    "defaultVal": "value of spark.files.io.connectionTimeout",
    "meaning": "Timeout for establishing a connection for fetching files in Spark RPC environments.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.checksum.enabled",
    "section": "Shuffle Behavior",
    "defaultVal": "true",
    "meaning": "Whether to calculate the checksum of shuffle data. If enabled, Spark will calculate the checksum values for each partition data within the map output file and store the values in a checksum file on the disk. When there's shuffle data corruption detected, Spark will try to diagnose the cause (e.g., network issue, disk issue, etc.) of the corruption by using the checksum file.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.checksum.algorithm",
    "section": "Shuffle Behavior",
    "defaultVal": "ADLER32",
    "meaning": "The algorithm is used to calculate the shuffle checksum. Currently, it only supports built-in algorithms of JDK, e.g., ADLER32, CRC32 and CRC32C.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.service.fetch.rdd.enabled",
    "section": "Shuffle Behavior",
    "defaultVal": "false",
    "meaning": "Whether to use the ExternalShuffleService for fetching disk persisted RDD blocks. In case of dynamic allocation if this feature is enabled executors having only disk persisted blocks are considered idle after `spark.dynamicAllocation.executorIdleTimeout ` and will be released accordingly.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.service.db.enabled",
    "section": "Shuffle Behavior",
    "defaultVal": "true",
    "meaning": "Whether to use db in ExternalShuffleService. Note that this only affects standalone mode.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.service.db.backend",
    "section": "Shuffle Behavior",
    "defaultVal": "ROCKSDB",
    "meaning": "Specifies a disk-based store used in shuffle service local db. Setting as ROCKSDB or LEVELDB (deprecated).",
    "sinceVersion": "3.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.eventLog.logBlockUpdates.enabled",
    "section": "Spark UI",
    "defaultVal": "false",
    "meaning": "Whether to log events for every block update, if `spark.eventLog.enabled ` is true. *Warning*: This will increase the size of the event log considerably.",
    "sinceVersion": "2.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.eventLog.longForm.enabled",
    "section": "Spark UI",
    "defaultVal": "false",
    "meaning": "If true, use the long form of call sites in the event log. Otherwise use the short form.",
    "sinceVersion": "2.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.eventLog.compress",
    "section": "Spark UI",
    "defaultVal": "true",
    "meaning": "Whether to compress logged events, if `spark.eventLog.enabled ` is true.",
    "sinceVersion": "1.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.eventLog.compression.codec",
    "section": "Spark UI",
    "defaultVal": "zstd",
    "meaning": "The codec to compress logged events. By default, Spark provides four codecs: `lz4 `,`lzf `,`snappy `, and `zstd `. You can also use fully qualified class names to specify the codec, e.g.`org.apache.spark.io.LZ4CompressionCodec `,`org.apache.spark.io.LZFCompressionCodec `,`org.apache.spark.io.SnappyCompressionCodec `, and `org.apache.spark.io.ZStdCompressionCodec ` .",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.eventLog.erasureCoding.enabled",
    "section": "Spark UI",
    "defaultVal": "false",
    "meaning": "Whether to allow event logs to use erasure coding, or turn erasure coding off, regardless of filesystem defaults. On HDFS, erasure coded files will not update as quickly as regular replicated files, so the application updates will take longer to appear in the History Server. Note that even if this is true, Spark will still not force the file to use erasure coding, it will simply use filesystem defaults.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.eventLog.excludedPatterns",
    "section": "Spark UI",
    "defaultVal": "(none)",
    "meaning": "Specifies comma-separated event names to be excluded from the event logs.",
    "sinceVersion": "4.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.eventLog.dir",
    "section": "Spark UI",
    "defaultVal": "file:///tmp/spark-events",
    "meaning": "Base directory in which Spark events are logged, if `spark.eventLog.enabled ` is true. Within this base directory, Spark creates a sub-directory for each application, and logs the events specific to the application in this directory. Users may want to set this to a unified location like an HDFS directory so history files can be read by the history server.",
    "sinceVersion": "1.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.eventLog.enabled",
    "section": "Spark UI",
    "defaultVal": "false",
    "meaning": "Whether to log Spark events, useful for reconstructing the Web UI after the application has finished.",
    "sinceVersion": "1.0.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-eventlog-ui"
  },
  {
    "key": "spark.eventLog.overwrite",
    "section": "Spark UI",
    "defaultVal": "false",
    "meaning": "Whether to overwrite any existing files.",
    "sinceVersion": "1.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.eventLog.buffer.kb",
    "section": "Spark UI",
    "defaultVal": "100k",
    "meaning": "Buffer size to use when writing to output streams, in KiB unless otherwise specified.",
    "sinceVersion": "1.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.eventLog.rolling.enabled",
    "section": "Spark UI",
    "defaultVal": "true",
    "meaning": "Whether rolling over event log files is enabled. If set to true, it cuts down each event log file to the configured size.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-eventlog-ui"
  },
  {
    "key": "spark.eventLog.rolling.maxFileSize",
    "section": "Spark UI",
    "defaultVal": "128m",
    "meaning": "When `spark.eventLog.rolling.enabled=true ` , specifies the max size of event log file before it's rolled over.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.dagGraph.retainedRootRDDs",
    "section": "Spark UI",
    "defaultVal": "Int.MaxValue",
    "meaning": "How many DAG graph nodes the Spark UI and status APIs remember before garbage collecting.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.groupSQLSubExecutionEnabled",
    "section": "Spark UI",
    "defaultVal": "true",
    "meaning": "Whether to group sub executions together in SQL UI when they belong to the same root execution",
    "sinceVersion": "3.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.enabled",
    "section": "Spark UI",
    "defaultVal": "true",
    "meaning": "Whether to run the web UI for the Spark application.",
    "sinceVersion": "1.1.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.store.path",
    "section": "Spark UI",
    "defaultVal": "None",
    "meaning": "Local directory where to cache application information for live UI. By default this is not set, meaning all application information will be kept in memory.",
    "sinceVersion": "3.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.killEnabled",
    "section": "Spark UI",
    "defaultVal": "true",
    "meaning": "Allows jobs and stages to be killed from the web UI.",
    "sinceVersion": "1.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.actionsViaGetEnabled",
    "section": "Spark UI",
    "defaultVal": "true on YARN, false otherwise",
    "meaning": "Whether the job/stage kill endpoints of the web UI accept HTTP GET requests in addition to POST. Left unset, this follows the cluster manager: GET is accepted when `spark.master `is `yarn ` , because the YARN ResourceManager/AM proxy does not forward POST requests, and refused everywhere else. Either way the state-changing endpoints require the random per-UI CSRF token embedded in the forms the UI renders, and reject prefetch requests (identified by the Purpose, Sec-Purpose, or X-Moz headers) and HEAD requests, so forged cross-site requests and incidental fetches cannot trigger them. Scripted clients can read the token from the jobs page before calling the endpoint. The kill controls on the jobs and stages pages are the same forms in both modes; only their method follows this setting. In GET mode the browser submits the token in the URL's query string, so it can be recorded in browser history and server or proxy access logs; it is random per UI instance and grants nothing beyond the UI's own state-changing endpoints. Prefetch rejection relies on the prefetcher identifying itself via those headers; one that sends none of them is not detected.",
    "sinceVersion": "4.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.threadDump.flamegraphEnabled",
    "section": "Spark UI",
    "defaultVal": "true",
    "meaning": "Whether to render the Flamegraph for executor thread dumps.",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.heapHistogramEnabled",
    "section": "Spark UI",
    "defaultVal": "true",
    "meaning": "Whether to show a link for executor heap histogram in Executor page.",
    "sinceVersion": "3.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.liveUpdate.period",
    "section": "Spark UI",
    "defaultVal": "100ms",
    "meaning": "How often to update live entities. -1 means \"never update\" when replaying applications, meaning only the last write will happen. For live applications, this avoids a few operations that we can live without when rapidly processing incoming task events.",
    "sinceVersion": "2.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.liveUpdate.minFlushPeriod",
    "section": "Spark UI",
    "defaultVal": "1s",
    "meaning": "Minimum time elapsed before stale UI data is flushed. This avoids UI staleness when incoming task events are not fired frequently.",
    "sinceVersion": "2.4.2",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.port",
    "section": "Spark UI",
    "defaultVal": "4040",
    "meaning": "Port for your application's dashboard, which shows memory and workload data.",
    "sinceVersion": "0.7.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.retainedJobs",
    "section": "Spark UI",
    "defaultVal": "1000",
    "meaning": "How many jobs the Spark UI and status APIs remember before garbage collecting. This is a target maximum, and fewer elements may be retained in some circumstances.",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.retainedStages",
    "section": "Spark UI",
    "defaultVal": "1000",
    "meaning": "How many stages the Spark UI and status APIs remember before garbage collecting. This is a target maximum, and fewer elements may be retained in some circumstances.",
    "sinceVersion": "0.9.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-eventlog-ui"
  },
  {
    "key": "spark.ui.retainedTasks",
    "section": "Spark UI",
    "defaultVal": "100000",
    "meaning": "How many tasks in one stage the Spark UI and status APIs remember before garbage collecting. This is a target maximum, and fewer elements may be retained in some circumstances.",
    "sinceVersion": "2.0.1",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-eventlog-ui"
  },
  {
    "key": "spark.ui.reverseProxy",
    "section": "Spark UI",
    "defaultVal": "false",
    "meaning": "Enable running Spark Master as reverse proxy for worker and application UIs. In this mode, Spark master will reverse proxy the worker and application UIs to enable access without requiring direct access to their hosts. Use it with caution, as worker and application UI will not be accessible directly, you will only be able to access them through spark master/proxy public URL. This setting affects all the workers and application UIs running in the cluster and must be set on all the workers, drivers and masters.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.reverseProxyUrl",
    "section": "Spark UI",
    "defaultVal": "",
    "meaning": "If the Spark UI should be served through another front-end reverse proxy, this is the URL for accessing the Spark master UI through that reverse proxy. This is useful when running proxy for authentication e.g. an OAuth proxy. The URL may contain a path prefix, like `http://mydomain.com/path/to/spark/`, allowing you to serve the UI for multiple Spark clusters and other web applications through the same virtual host and port. Normally, this should be an absolute URL including scheme (http/https), host and port. It is possible to specify a relative URL starting with \"/\" here. In this case, all URLs generated by the Spark UI and Spark REST APIs will be server-relative links -- this will still work, as the entire Spark UI is served through the same host and port. The setting affects link generation in the Spark UI, but the front-end reverse proxy is responsible for • stripping a path prefix before forwarding the request, • rewriting redirects which point directly to the Spark master, • redirecting access from `http://mydomain.com/path/to/spark `to `http://mydomain.com/path/to/spark/`(trailing slash after path prefix); otherwise relative links on the master page do not work correctly. This setting affects all the workers and application UIs running in the cluster and must be set identically on all the workers, drivers and masters. In is only effective when `spark.ui.reverseProxy `is turned on. This setting is not needed when the Spark master web UI is directly reachable. Note that the value of the setting can't contain the keyword `proxy `or `history ` after split by \"/\". Spark UI relies on both keywords for getting REST API endpoints from URIs.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.proxyRedirectUri",
    "section": "Spark UI",
    "defaultVal": "",
    "meaning": "Where to address redirects when Spark is running behind a proxy. This will make Spark modify redirect responses so they point to the proxy server, instead of the Spark UI's own address. This should be only the address of the server, without any prefix paths for the application; the prefix should be set either by the proxy server itself (by adding the `X-Forwarded-Context ` request header), or by setting the proxy base in the Spark app's configuration.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.showConsoleProgress",
    "section": "Spark UI",
    "defaultVal": "false",
    "meaning": "Show the progress bar in the console. The progress bar shows the progress of stages that run for longer than 500ms. If multiple stages run at the same time, multiple progress bars will be displayed on the same line. Note: In shell environment, the default value of spark.ui.showConsoleProgress is true.",
    "sinceVersion": "1.2.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.consoleProgress.update.interval",
    "section": "Spark UI",
    "defaultVal": "200",
    "meaning": "An interval in milliseconds to update the progress bar in the console.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.custom.executor.log.url",
    "section": "Spark UI",
    "defaultVal": "(none)",
    "meaning": "Specifies custom spark executor log URL for supporting external log service instead of using cluster managers' application log URLs in Spark UI. Spark will support some path variables via patterns which can vary on cluster manager. Please check the documentation for your cluster manager to see which patterns are supported, if any. Please note that this configuration also replaces original log urls in event log, which will be also effective when accessing the application on history server. The new log urls must be permanent, otherwise you might have dead link for executor log urls. For now, only YARN and K8s cluster manager supports this configuration",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.prometheus.enabled",
    "section": "Spark UI",
    "defaultVal": "true",
    "meaning": "Expose executor metrics at /metrics/executors/prometheus at driver web page.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.worker.ui.retainedExecutors",
    "section": "Spark UI",
    "defaultVal": "1000",
    "meaning": "How many finished executors the Spark UI and status APIs remember before garbage collecting.",
    "sinceVersion": "1.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.worker.ui.retainedDrivers",
    "section": "Spark UI",
    "defaultVal": "1000",
    "meaning": "How many finished drivers the Spark UI and status APIs remember before garbage collecting.",
    "sinceVersion": "1.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.sql.ui.retainedExecutions",
    "section": "Spark UI",
    "defaultVal": "1000",
    "meaning": "How many finished executions the Spark UI and status APIs remember before garbage collecting.",
    "sinceVersion": "1.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.streaming.ui.retainedBatches",
    "section": "Spark UI",
    "defaultVal": "1000",
    "meaning": "How many finished batches the Spark UI and status APIs remember before garbage collecting.",
    "sinceVersion": "1.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.retainedDeadExecutors",
    "section": "Spark UI",
    "defaultVal": "100",
    "meaning": "How many dead executors the Spark UI and status APIs remember before garbage collecting.",
    "sinceVersion": "2.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.filters",
    "section": "Spark UI",
    "defaultVal": "None",
    "meaning": "Comma separated list of filter class names to apply to the Spark Web UI. The filter should be a standard javax servlet Filter . Filter parameters can also be specified in the configuration, by setting config entries of the form `spark.<class name of filter>.param.<param name>=<value>`For example:`spark.ui.filters=com.test.filter1 ` `spark.com.test.filter1.param.name1=foo ` `spark.com.test.filter1.param.name2=bar `",
    "sinceVersion": "1.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.requestHeaderSize",
    "section": "Spark UI",
    "defaultVal": "8k",
    "meaning": "The maximum allowed size for a HTTP request header, in bytes unless otherwise specified. This setting applies for the Spark History Server too.",
    "sinceVersion": "2.2.3",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.timelineEnabled",
    "section": "Spark UI",
    "defaultVal": "true",
    "meaning": "Whether to display event timeline data on UI pages.",
    "sinceVersion": "3.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.timeline.executors.maximum",
    "section": "Spark UI",
    "defaultVal": "250",
    "meaning": "The maximum number of executors shown in the event timeline.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.timeline.jobs.maximum",
    "section": "Spark UI",
    "defaultVal": "500",
    "meaning": "The maximum number of jobs shown in the event timeline.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.timeline.stages.maximum",
    "section": "Spark UI",
    "defaultVal": "500",
    "meaning": "The maximum number of stages shown in the event timeline.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.ui.timeline.tasks.maximum",
    "section": "Spark UI",
    "defaultVal": "1000",
    "meaning": "The maximum number of tasks shown in the event timeline.",
    "sinceVersion": "1.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.broadcast.compress",
    "section": "Compression and Serialization",
    "defaultVal": "true",
    "meaning": "Whether to compress broadcast variables before sending them. Generally a good idea. Compression will use `spark.io.compression.codec ` .",
    "sinceVersion": "0.6.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.checkpoint.dir",
    "section": "Compression and Serialization",
    "defaultVal": "(none)",
    "meaning": "Set the default directory for checkpointing. It can be overwritten by SparkContext.setCheckpointDir.",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.checkpoint.compress",
    "section": "Compression and Serialization",
    "defaultVal": "true",
    "meaning": "Whether to compress RDD checkpoints. Generally a good idea. Compression will use `spark.io.compression.codec ` .",
    "sinceVersion": "2.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.io.compression.codec",
    "section": "Compression and Serialization",
    "defaultVal": "lz4",
    "meaning": "The codec used to compress internal data such as RDD partitions, event log, broadcast variables and shuffle outputs. By default, Spark provides four codecs: `lz4 `,`lzf `,`snappy `, and `zstd `. You can also use fully qualified class names to specify the codec, e.g.`org.apache.spark.io.LZ4CompressionCodec `,`org.apache.spark.io.LZFCompressionCodec `,`org.apache.spark.io.SnappyCompressionCodec `, and `org.apache.spark.io.ZStdCompressionCodec ` .",
    "sinceVersion": "0.8.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.io.compression.lz4.blockSize",
    "section": "Compression and Serialization",
    "defaultVal": "32k",
    "meaning": "Block size used in LZ4 compression, in the case when LZ4 compression codec is used. Lowering this block size will also lower shuffle memory usage when LZ4 is used. Default unit is bytes, unless otherwise specified. This configuration only applies to `spark.io.compression.codec ` .",
    "sinceVersion": "1.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.io.compression.snappy.blockSize",
    "section": "Compression and Serialization",
    "defaultVal": "32k",
    "meaning": "Block size in Snappy compression, in the case when Snappy compression codec is used. Lowering this block size will also lower shuffle memory usage when Snappy is used. Default unit is bytes, unless otherwise specified. This configuration only applies to `spark.io.compression.codec ` .",
    "sinceVersion": "1.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.io.compression.zstd.level",
    "section": "Compression and Serialization",
    "defaultVal": "1",
    "meaning": "Compression level for Zstd compression codec. Increasing the compression level will result in better compression at the expense of more CPU and memory. This configuration only applies to `spark.io.compression.codec ` .",
    "sinceVersion": "2.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.io.compression.zstd.bufferSize",
    "section": "Compression and Serialization",
    "defaultVal": "32k",
    "meaning": "Buffer size in bytes used in Zstd compression, in the case when Zstd compression codec is used. Lowering this size will lower the shuffle memory usage when Zstd is used, but it might increase the compression cost because of excessive JNI call overhead. This configuration only applies to `spark.io.compression.codec ` . The value must be positive and less than or equal to 2147483632 bytes.",
    "sinceVersion": "2.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.io.compression.zstd.bufferPool.enabled",
    "section": "Compression and Serialization",
    "defaultVal": "true",
    "meaning": "If true, enable buffer pool of ZSTD JNI library.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.io.compression.zstd.strategy",
    "section": "Compression and Serialization",
    "defaultVal": "(none)",
    "meaning": "Compression strategy for Zstd compression codec. The higher the value is, the more complex it becomes, usually resulting stronger but slower compression or higher CPU cost.",
    "sinceVersion": "4.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.io.compression.zstd.workers",
    "section": "Compression and Serialization",
    "defaultVal": "0",
    "meaning": "Thread size spawned to compress in parallel when using Zstd. When value is 0 no worker is spawned, it works in single-threaded mode. When value > 0, it triggers asynchronous mode, corresponding number of threads are spawned. More workers improve performance, but also increase memory cost.",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.io.compression.lzf.parallel.enabled",
    "section": "Compression and Serialization",
    "defaultVal": "true",
    "meaning": "When true, LZF compression will use multiple threads to compress data in parallel.",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.kryo.classesToRegister",
    "section": "Compression and Serialization",
    "defaultVal": "(none)",
    "meaning": "If you use Kryo serialization, give a comma-separated list of custom class names to register with Kryo. See the tuning guide for more details.",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.kryo.referenceTracking",
    "section": "Compression and Serialization",
    "defaultVal": "true",
    "meaning": "Whether to track references to the same object when serializing data with Kryo, which is necessary if your object graphs have loops and useful for efficiency if they contain multiple copies of the same object. Can be disabled to improve performance if you know this is not the case.",
    "sinceVersion": "0.8.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.kryo.registrationRequired",
    "section": "Compression and Serialization",
    "defaultVal": "false",
    "meaning": "Whether to require registration with Kryo. If set to 'true', Kryo will throw an exception if an unregistered class is serialized. If set to false (the default), Kryo will write unregistered class names along with each object. Writing class names can cause significant performance overhead, so enabling this option can enforce strictly that a user has not omitted classes from registration.",
    "sinceVersion": "1.1.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-kryo-serializer"
  },
  {
    "key": "spark.kryo.registrator",
    "section": "Compression and Serialization",
    "defaultVal": "(none)",
    "meaning": "If you use Kryo serialization, give a comma-separated list of classes that register your custom classes with Kryo. This property is useful if you need to register your classes in a custom way, e.g. to specify a custom field serializer. Otherwise `spark.kryo.classesToRegister `is simpler. It should be set to classes that extend `KryoRegistrator ` . See the tuning guide for more details.",
    "sinceVersion": "0.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.kryo.unsafe",
    "section": "Compression and Serialization",
    "defaultVal": "true",
    "meaning": "Whether to use unsafe based Kryo serializer. Can be substantially faster by using Unsafe Based IO.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.kryoserializer.buffer.max",
    "section": "Compression and Serialization",
    "defaultVal": "64m",
    "meaning": "Maximum allowable size of Kryo serialization buffer, in MiB unless otherwise specified. This must be larger than any object you attempt to serialize and must be less than 2048m. Increase this if you get a \"buffer limit exceeded\" exception inside Kryo.",
    "sinceVersion": "1.4.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-kryo-serializer"
  },
  {
    "key": "spark.kryoserializer.buffer",
    "section": "Compression and Serialization",
    "defaultVal": "64k",
    "meaning": "Initial size of Kryo's serialization buffer, in KiB unless otherwise specified. Note that there will be one buffer per core on each worker. This buffer will grow up to `spark.kryoserializer.buffer.max ` if needed.",
    "sinceVersion": "1.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.rdd.compress",
    "section": "Compression and Serialization",
    "defaultVal": "true",
    "meaning": "Whether to compress serialized RDD partitions (e.g. for `StorageLevel.MEMORY_ONLY_SER `in Java and Scala or `StorageLevel.MEMORY_ONLY `in Python). Can save substantial space at the cost of some extra CPU time. Compression will use `spark.io.compression.codec ` .",
    "sinceVersion": "0.6.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.serializer",
    "section": "Compression and Serialization",
    "defaultVal": "org.apache.spark.serializer. JavaSerializer",
    "meaning": "Class to use for serializing objects that will be sent over the network or need to be cached in serialized form. The default of Java serialization works with any Serializable Java object but is quite slow, so we recommend using `org.apache.spark.serializer.KryoSerializer `and configuring Kryo serialization when speed is necessary. Can be any subclass of `org.apache.spark.Serializer ` .",
    "sinceVersion": "0.5.0",
    "mutability": "JVM / Deploy-Time",
    "deepDiveId": "conf-kryo-serializer"
  },
  {
    "key": "spark.serializer.objectStreamReset",
    "section": "Compression and Serialization",
    "defaultVal": "100",
    "meaning": "When serializing using org.apache.spark.serializer.JavaSerializer, the serializer caches objects to prevent writing redundant data, however that stops garbage collection of those objects. By calling 'reset' you flush that info from the serializer, and allow old objects to be collected. To turn off this periodic reset set it to -1. By default it will reset the serializer every 100 objects.",
    "sinceVersion": "1.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.memory.fraction",
    "section": "Memory Management",
    "defaultVal": "0.6",
    "meaning": "Fraction of (heap space - 300MB) used for execution and storage. The lower this is, the more frequently spills and cached data eviction occur. The purpose of this config is to set aside memory for internal metadata, user data structures, and imprecise size estimation in the case of sparse, unusually large records. Leaving this at the default value is recommended. For more detail, including important information about correctly tuning JVM garbage collection when increasing this value, see this description .",
    "sinceVersion": "1.6.0",
    "mutability": "JVM / Deploy-Time",
    "deepDiveId": "conf-memory-fraction"
  },
  {
    "key": "spark.memory.storageFraction",
    "section": "Memory Management",
    "defaultVal": "0.5",
    "meaning": "Amount of storage memory immune to eviction, expressed as a fraction of the size of the region set aside by `spark.memory.fraction ` . The higher this is, the less working memory may be available to execution and tasks may spill to disk more often. Leaving this at the default value is recommended. For more detail, see this description .",
    "sinceVersion": "1.6.0",
    "mutability": "JVM / Deploy-Time",
    "deepDiveId": "conf-memory-fraction"
  },
  {
    "key": "spark.memory.offHeap.enabled",
    "section": "Memory Management",
    "defaultVal": "false",
    "meaning": "If true, Spark will attempt to use off-heap memory for certain operations. If off-heap memory use is enabled, then `spark.memory.offHeap.size ` must be positive.",
    "sinceVersion": "1.6.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.memory.offHeap.size",
    "section": "Memory Management",
    "defaultVal": "0",
    "meaning": "The absolute amount of memory which can be used for off-heap allocation, in bytes unless otherwise specified. This setting has no impact on heap memory usage, so if your executors' total memory consumption must fit within some hard limit then be sure to shrink your JVM heap size accordingly. This must be set to a positive value when `spark.memory.offHeap.enabled=true ` .",
    "sinceVersion": "1.6.0",
    "mutability": "JVM / Deploy-Time"
  },
  {
    "key": "spark.memory.unmanagedMemoryPollingInterval",
    "section": "Memory Management",
    "defaultVal": "0s",
    "meaning": "Interval for polling unmanaged memory users to track their memory usage. Unmanaged memory users are components that manage their own memory outside of Spark's core memory management, such as RocksDB for Streaming State Store. Setting this to 0 disables unmanaged memory polling.",
    "sinceVersion": "4.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.storage.unrollMemoryThreshold",
    "section": "Memory Management",
    "defaultVal": "1024 * 1024",
    "meaning": "Initial memory to request before unrolling any block.",
    "sinceVersion": "1.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.storage.replication.proactive",
    "section": "Memory Management",
    "defaultVal": "true",
    "meaning": "Enables proactive block replication for RDD blocks. Cached RDD block replicas lost due to executor failures are replenished if there are any existing available replicas. This tries to get the replication level of the block to the initial number.",
    "sinceVersion": "2.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.storage.localDiskByExecutors.cacheSize",
    "section": "Memory Management",
    "defaultVal": "1000",
    "meaning": "The max number of executors for which the local dirs are stored. This size is both applied for the driver and both for the executors side to avoid having an unbounded store. This cache will be used to avoid the network in case of fetching disk persisted RDD blocks or shuffle blocks (when `spark.shuffle.readHostLocalDisk ` is set) from the same host.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.cleaner.periodicGC.interval",
    "section": "Memory Management",
    "defaultVal": "30min",
    "meaning": "Controls how often to trigger a garbage collection. Setting this to 0 or a negative value disables the periodic garbage collection. This context cleaner triggers cleanups only when weak references are garbage collected. In long-running applications with large driver JVMs, where there is little memory pressure on the driver, this may happen very occasionally or not at all. Not cleaning at all may lead to executors running out of disk space after a while.",
    "sinceVersion": "1.6.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.cleaner.referenceTracking",
    "section": "Memory Management",
    "defaultVal": "true",
    "meaning": "Enables or disables context cleaning.",
    "sinceVersion": "1.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.cleaner.referenceTracking.blocking",
    "section": "Memory Management",
    "defaultVal": "true",
    "meaning": "Controls whether the cleaning thread should block on cleanup tasks (other than shuffle, which is controlled by `spark.cleaner.referenceTracking.blocking.shuffle ` Spark property).",
    "sinceVersion": "1.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.cleaner.referenceTracking.blocking.shuffle",
    "section": "Memory Management",
    "defaultVal": "false",
    "meaning": "Controls whether the cleaning thread should block on shuffle cleanup tasks.",
    "sinceVersion": "1.1.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.cleaner.referenceTracking.cleanCheckpoints",
    "section": "Memory Management",
    "defaultVal": "false",
    "meaning": "Controls whether to clean checkpoint files if the reference is out of scope.",
    "sinceVersion": "1.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.broadcast.blockSize",
    "section": "Execution Behavior",
    "defaultVal": "4m",
    "meaning": "Size of each piece of a block for `TorrentBroadcastFactory `, in KiB unless otherwise specified. Too large a value decreases parallelism during broadcast (makes it slower); however, if it is too small,`BlockManager ` might take a performance hit.",
    "sinceVersion": "0.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.broadcast.checksum",
    "section": "Execution Behavior",
    "defaultVal": "true",
    "meaning": "Whether to enable checksum for broadcast. If enabled, broadcasts will include a checksum, which can help detect corrupted blocks, at the cost of computing and sending a little more data. It's possible to disable it if the network has other mechanisms to guarantee data won't be corrupted during broadcast.",
    "sinceVersion": "2.1.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.broadcast.UDFCompressionThreshold",
    "section": "Execution Behavior",
    "defaultVal": "1 * 1024 * 1024",
    "meaning": "The threshold at which user-defined functions (UDFs) and Python RDD commands are compressed by broadcast in bytes unless otherwise specified.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.executor.cores",
    "section": "Execution Behavior",
    "defaultVal": "1 in YARN mode, all the available cores on the worker in standalone mode.",
    "meaning": "The number of cores to use on each executor.",
    "sinceVersion": "1.0.0",
    "mutability": "JVM / Deploy-Time",
    "deepDiveId": "conf-executor-cores"
  },
  {
    "key": "spark.default.parallelism",
    "section": "Execution Behavior",
    "defaultVal": "For distributed shuffle operations like reduceByKey and join , the largest number of partitions in a parent RDD. For operations like parallelize with no parent RDDs, it depends on the cluster manager: • Local mode: number of cores on the local machine • Others: total number of cores on all executor nodes or 2, whichever is larger",
    "meaning": "Default number of partitions in RDDs returned by transformations like `join `,`reduceByKey `, and `parallelize ` when not set by user.",
    "sinceVersion": "0.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.executor.heartbeatInterval",
    "section": "Execution Behavior",
    "defaultVal": "10s",
    "meaning": "Interval between each executor's heartbeats to the driver. Heartbeats let the driver know that the executor is still alive and update it with metrics for in-progress tasks. spark.executor.heartbeatInterval should be significantly less than spark.network.timeout",
    "sinceVersion": "1.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.files.fetchTimeout",
    "section": "Execution Behavior",
    "defaultVal": "60s",
    "meaning": "Communication timeout to use when fetching files added through SparkContext.addFile() from the driver.",
    "sinceVersion": "1.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.files.useFetchCache",
    "section": "Execution Behavior",
    "defaultVal": "true",
    "meaning": "If set to true (default), file fetching will use a local cache that is shared by executors that belong to the same application, which can improve task launching performance when running many executors on the same host. If set to false, these caching optimizations will be disabled and all executors will fetch their own copies of files. This optimization may be disabled in order to use Spark local directories that reside on NFS filesystems (see SPARK-6313 for more details).",
    "sinceVersion": "1.2.2",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.files.overwrite",
    "section": "Execution Behavior",
    "defaultVal": "false",
    "meaning": "Whether to overwrite any files which exist at the startup. Users can not overwrite the files added by `SparkContext.addFile `or `SparkContext.addJar `before even if this option is set `true ` .",
    "sinceVersion": "1.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.files.ignoreCorruptFiles",
    "section": "Execution Behavior",
    "defaultVal": "false",
    "meaning": "Whether to ignore corrupt files. If true, the Spark jobs will continue to run when encountering corrupted or non-existing files and contents that have been read will still be returned.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.files.ignoreMissingFiles",
    "section": "Execution Behavior",
    "defaultVal": "false",
    "meaning": "Whether to ignore missing files. If true, the Spark jobs will continue to run when encountering missing files and the contents that have been read will still be returned.",
    "sinceVersion": "2.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.files.maxPartitionBytes",
    "section": "Execution Behavior",
    "defaultVal": "134217728 (128 MiB)",
    "meaning": "The maximum number of bytes to pack into a single partition when reading files.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.files.openCostInBytes",
    "section": "Execution Behavior",
    "defaultVal": "4194304 (4 MiB)",
    "meaning": "The estimated cost to open a file, measured by the number of bytes could be scanned at the same time. This is used when putting multiple files into a partition. It is better to overestimate, then the partitions with small files will be faster than partitions with bigger files.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.hadoop.cloneConf",
    "section": "Execution Behavior",
    "defaultVal": "false",
    "meaning": "If set to true, clones a new Hadoop `Configuration `object for each task. This option should be enabled to work around `Configuration ` thread-safety issues (see SPARK-2546 for more details). This is disabled by default in order to avoid unexpected performance regressions for jobs that are not affected by these issues.",
    "sinceVersion": "1.0.3",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.hadoop.validateOutputSpecs",
    "section": "Execution Behavior",
    "defaultVal": "true",
    "meaning": "If set to true, validates the output specification (e.g. checking if the output directory already exists) used in saveAsHadoopFile and other variants. This can be disabled to silence exceptions due to pre-existing output directories. We recommend that users do not disable this except if trying to achieve compatibility with previous versions of Spark. Simply use Hadoop's FileSystem API to delete output directories by hand. This setting is ignored for jobs generated through Spark Streaming's StreamingContext, since data may need to be rewritten to pre-existing output directories during checkpoint recovery.",
    "sinceVersion": "1.0.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.storage.memoryMapThreshold",
    "section": "Execution Behavior",
    "defaultVal": "2m",
    "meaning": "Size of a block above which Spark memory maps when reading a block from disk. Default unit is bytes, unless specified otherwise. This prevents Spark from memory mapping very small blocks. In general, memory mapping has high overhead for blocks close to or below the page size of the operating system.",
    "sinceVersion": "0.9.2",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.storage.decommission.enabled",
    "section": "Execution Behavior",
    "defaultVal": "false",
    "meaning": "Whether to decommission the block manager when decommissioning executor.",
    "sinceVersion": "3.1.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-decommission"
  },
  {
    "key": "spark.storage.decommission.shuffleBlocks.enabled",
    "section": "Execution Behavior",
    "defaultVal": "true",
    "meaning": "Whether to transfer shuffle blocks during block manager decommissioning. Requires a migratable shuffle resolver (like sort based shuffle).",
    "sinceVersion": "3.1.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-decommission"
  },
  {
    "key": "spark.storage.decommission.shuffleBlocks.maxThreads",
    "section": "Execution Behavior",
    "defaultVal": "8",
    "meaning": "Maximum number of threads to use in migrating shuffle files.",
    "sinceVersion": "3.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.storage.decommission.rddBlocks.enabled",
    "section": "Execution Behavior",
    "defaultVal": "true",
    "meaning": "Whether to transfer RDD blocks during block manager decommissioning.",
    "sinceVersion": "3.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.storage.decommission.fallbackStorage.path",
    "section": "Execution Behavior",
    "defaultVal": "(none)",
    "meaning": "The location for fallback storage during block manager decommissioning. For example, `s3a://spark-storage/` . In case of empty, fallback storage is disabled. The storage should be managed by TTL because Spark will not clean it up.",
    "sinceVersion": "3.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.storage.decommission.fallbackStorage.cleanUp",
    "section": "Execution Behavior",
    "defaultVal": "false",
    "meaning": "If true, Spark cleans up its fallback storage data during shutting down.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.storage.decommission.shuffleBlocks.maxDiskSize",
    "section": "Execution Behavior",
    "defaultVal": "(none)",
    "meaning": "Maximum disk space to use to store shuffle blocks before rejecting remote shuffle blocks. Rejecting remote shuffle blocks means that an executor will not receive any shuffle migrations, and if there are no other executors available for migration then shuffle blocks will be lost unless `spark.storage.decommission.fallbackStorage.path ` is configured.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.hadoop.mapreduce.fileoutputcommitter.algorithm.version",
    "section": "Execution Behavior",
    "defaultVal": "1",
    "meaning": "The file output committer algorithm version, valid algorithm version number: 1 or 2. Note that 2 may cause a correctness issue like MAPREDUCE-7282.",
    "sinceVersion": "2.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.eventLog.logStageExecutorMetrics",
    "section": "Executor Metrics",
    "defaultVal": "false",
    "meaning": "Whether to write per-stage peaks of executor metrics (for each executor) to the event log. Note: The metrics are polled (collected) and sent in the executor heartbeat, and this is always done; this configuration is only to determine if aggregated metric peaks are written to the event log.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.executor.processTreeMetrics.enabled",
    "section": "Executor Metrics",
    "defaultVal": "false",
    "meaning": "Whether to collect process tree metrics (from the /proc filesystem) when collecting executor metrics. Note: The process tree metrics are collected only if the /proc filesystem exists.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.executor.metrics.pollingInterval",
    "section": "Executor Metrics",
    "defaultVal": "0",
    "meaning": "How often to collect executor metrics (in milliseconds). If 0, the polling is done on executor heartbeats (thus at the heartbeat interval, specified by `spark.executor.heartbeatInterval ` ). If positive, the polling is done at this interval.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.eventLog.gcMetrics.youngGenerationGarbageCollectors",
    "section": "Executor Metrics",
    "defaultVal": "Copy,PS Scavenge,ParNew,G1 Young Generation",
    "meaning": "Names of supported young generation garbage collector. A name usually is the return of GarbageCollectorMXBean.getName. The built-in young generation garbage collectors are Copy,PS Scavenge,ParNew,G1 Young Generation.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.eventLog.gcMetrics.oldGenerationGarbageCollectors",
    "section": "Executor Metrics",
    "defaultVal": "MarkSweepCompact,PS MarkSweep,ConcurrentMarkSweep,G1 Old Generation",
    "meaning": "Names of supported old generation garbage collector. A name usually is the return of GarbageCollectorMXBean.getName. The built-in old generation garbage collectors are MarkSweepCompact,PS MarkSweep,ConcurrentMarkSweep,G1 Old Generation.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.executor.metrics.fileSystemSchemes",
    "section": "Executor Metrics",
    "defaultVal": "file,hdfs",
    "meaning": "The file system schemes to report in executor metrics.",
    "sinceVersion": "3.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.rpc.message.maxSize",
    "section": "Networking",
    "defaultVal": "128",
    "meaning": "Maximum message size (in MiB) to allow in \"control plane\" communication; generally only applies to map output size information sent between executors and the driver. Increase this if you are running jobs with many thousands of map and reduce tasks and see messages about the RPC message size.",
    "sinceVersion": "2.0.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-network-timeout"
  },
  {
    "key": "spark.blockManager.port",
    "section": "Networking",
    "defaultVal": "(random)",
    "meaning": "Port for all block managers to listen on. These exist on both the driver and the executors.",
    "sinceVersion": "1.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.driver.blockManager.port",
    "section": "Networking",
    "defaultVal": "(value of spark.blockManager.port)",
    "meaning": "Driver-specific port for the block manager to listen on, for cases where it cannot use the same configuration as executors.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.driver.bindAddress",
    "section": "Networking",
    "defaultVal": "(value of spark.driver.host)",
    "meaning": "Hostname or IP address where to bind listening sockets. This config overrides the SPARK_LOCAL_IP environment variable (see below). It also allows a different address from the local one to be advertised to executors or external systems. This is useful, for example, when running containers with bridged networking. For this to properly work, the different ports used by the driver (RPC, block manager and UI) need to be forwarded from the container's host.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.driver.host",
    "section": "Networking",
    "defaultVal": "(local hostname)",
    "meaning": "Hostname or IP address for the driver. This is used for communicating with the executors and the standalone Master.",
    "sinceVersion": "0.7.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.driver.port",
    "section": "Networking",
    "defaultVal": "(random)",
    "meaning": "Port for the driver to listen on. This is used for communicating with the executors and the standalone Master.",
    "sinceVersion": "0.7.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.driver.metrics.pollingInterval",
    "section": "Networking",
    "defaultVal": "10s",
    "meaning": "How often to collect driver metrics (in milliseconds). If unset, the polling is done at the executor heartbeat interval. If set, the polling is done at this interval.",
    "sinceVersion": "4.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.io.mode.default",
    "section": "Networking",
    "defaultVal": "AUTO",
    "meaning": "The default IO mode for Netty transports. One of `NIO `,`EPOLL `,`KQUEUE `, or `AUTO `. The default value is `AUTO `which means to use native Netty libraries if available. In other words, for Linux environments,`EPOLL `is used if available before using `NIO `. For MacOS/BSD environments,`KQUEUE `is used if available before using `NIO ` .",
    "sinceVersion": "4.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.rpc.io.backLog",
    "section": "Networking",
    "defaultVal": "64",
    "meaning": "Length of the accept queue for the RPC server. For large applications, this value may need to be increased, so that incoming connections are not dropped when a large number of connections arrives in a short period of time.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.network.timeout",
    "section": "Networking",
    "defaultVal": "120s",
    "meaning": "Default timeout for all network interactions. This config will be used in place of `spark.storage.blockManagerHeartbeatTimeoutMs `,`spark.shuffle.io.connectionTimeout `,`spark.rpc.askTimeout `or `spark.rpc.lookupTimeout ` if they are not configured.",
    "sinceVersion": "1.3.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-network-timeout"
  },
  {
    "key": "spark.network.timeoutInterval",
    "section": "Networking",
    "defaultVal": "60s",
    "meaning": "Interval for the driver to check and expire dead executors.",
    "sinceVersion": "1.3.2",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.network.io.preferDirectBufs",
    "section": "Networking",
    "defaultVal": "true",
    "meaning": "If enabled then off-heap buffer allocations are preferred by the shared allocators. Off-heap buffers are used to reduce garbage collection during shuffle and cache block transfer. For environments where off-heap memory is tightly limited, users may wish to turn this off to force all allocations to be on-heap.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.port.maxRetries",
    "section": "Networking",
    "defaultVal": "16",
    "meaning": "Maximum number of retries when binding to a port before giving up. When a port is given a specific value (non 0), each subsequent retry will increment the port used in the previous attempt by 1 before retrying. This essentially allows it to try a range of ports from the start port specified to port + maxRetries.",
    "sinceVersion": "1.1.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.rpc.askTimeout",
    "section": "Networking",
    "defaultVal": "spark.network.timeout",
    "meaning": "Duration for an RPC ask operation to wait before timing out.",
    "sinceVersion": "1.4.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-network-timeout"
  },
  {
    "key": "spark.rpc.lookupTimeout",
    "section": "Networking",
    "defaultVal": "120s",
    "meaning": "Duration for an RPC remote endpoint lookup operation to wait before timing out.",
    "sinceVersion": "1.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.network.maxRemoteBlockSizeFetchToMem",
    "section": "Networking",
    "defaultVal": "200m",
    "meaning": "Remote block will be fetched to disk when size of the block is above this threshold in bytes. This is to avoid a giant request takes too much memory. Note this configuration will affect both shuffle fetch and block manager remote block fetch. For users who enabled external shuffle service, this feature can only work when external shuffle service is at least 2.3.0.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.rpc.io.connectionTimeout",
    "section": "Networking",
    "defaultVal": "value of spark.network.timeout",
    "meaning": "Timeout for the established connections between RPC peers to be marked as idled and closed if there are outstanding RPC requests but no traffic on the channel for at least `connectionTimeout ` .",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.rpc.io.connectionCreationTimeout",
    "section": "Networking",
    "defaultVal": "value of spark.rpc.io.connectionTimeout",
    "meaning": "Timeout for establishing a connection between RPC peers.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.cores.max",
    "section": "Scheduling",
    "defaultVal": "(not set)",
    "meaning": "When running on a standalone deploy cluster , the maximum amount of CPU cores to request for the application from across the cluster (not from each machine). If not set, the default will be `spark.deploy.defaultCores ` on Spark's standalone cluster manager.",
    "sinceVersion": "0.6.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.locality.wait",
    "section": "Scheduling",
    "defaultVal": "3s",
    "meaning": "How long to wait to launch a data-local task before giving up and launching it on a less-local node. The same wait will be used to step through multiple locality levels (process-local, node-local, rack-local and then any). It is also possible to customize the waiting time for each level by setting `spark.locality.wait.node ` , etc. You should increase this setting if your tasks are long and see poor locality, but the default usually works well.",
    "sinceVersion": "0.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.locality.wait.node",
    "section": "Scheduling",
    "defaultVal": "spark.locality.wait",
    "meaning": "Customize the locality wait for node locality. For example, you can set this to 0 to skip node locality and search immediately for rack locality (if your cluster has rack information).",
    "sinceVersion": "0.8.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.locality.wait.process",
    "section": "Scheduling",
    "defaultVal": "spark.locality.wait",
    "meaning": "Customize the locality wait for process locality. This affects tasks that attempt to access cached data in a particular executor process.",
    "sinceVersion": "0.8.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.locality.wait.rack",
    "section": "Scheduling",
    "defaultVal": "spark.locality.wait",
    "meaning": "Customize the locality wait for rack locality.",
    "sinceVersion": "0.8.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.scheduler.maxRegisteredResourcesWaitingTime",
    "section": "Scheduling",
    "defaultVal": "30s",
    "meaning": "Maximum amount of time to wait for resources to register before scheduling begins.",
    "sinceVersion": "1.1.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.scheduler.minRegisteredResourcesRatio",
    "section": "Scheduling",
    "defaultVal": "0.8 for KUBERNETES mode; 0.8 for YARN mode; 0.0 for standalone mode",
    "meaning": "The minimum ratio of registered resources (registered resources / total expected resources) (resources are executors in yarn mode and Kubernetes mode, CPU cores in standalone mode) to wait for before scheduling begins. Specified as a double between 0.0 and 1.0. Regardless of whether the minimum ratio of resources has been reached, the maximum amount of time it will wait before scheduling begins is controlled by config `spark.scheduler.maxRegisteredResourcesWaitingTime ` .",
    "sinceVersion": "1.1.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.scheduler.mode",
    "section": "Scheduling",
    "defaultVal": "FIFO",
    "meaning": "The scheduling mode between jobs submitted to the same SparkContext. Can be set to `FAIR ` to use fair sharing instead of queueing jobs one after another. Useful for multi-user services.",
    "sinceVersion": "0.8.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.scheduler.revive.interval",
    "section": "Scheduling",
    "defaultVal": "1s",
    "meaning": "The interval length for the scheduler to revive the worker resource offers to run tasks.",
    "sinceVersion": "0.8.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.scheduler.listenerbus.eventqueue.capacity",
    "section": "Scheduling",
    "defaultVal": "10000",
    "meaning": "The default capacity for event queues. Spark will try to initialize an event queue using capacity specified by `spark.scheduler.listenerbus.eventqueue.queueName.capacity ` first. If it's not configured, Spark will use the default capacity specified by this config. Note that capacity must be greater than 0. Consider increasing value (e.g. 20000) if listener events are dropped. Increasing this value may result in the driver using more memory.",
    "sinceVersion": "2.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.scheduler.listenerbus.eventqueue.shared.capacity",
    "section": "Scheduling",
    "defaultVal": "spark.scheduler.listenerbus.eventqueue.capacity",
    "meaning": "Capacity for shared event queue in Spark listener bus, which hold events for external listener(s) that register to the listener bus. Consider increasing value, if the listener events corresponding to shared queue are dropped. Increasing this value may result in the driver using more memory.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.scheduler.listenerbus.eventqueue.appStatus.capacity",
    "section": "Scheduling",
    "defaultVal": "spark.scheduler.listenerbus.eventqueue.capacity",
    "meaning": "Capacity for appStatus event queue, which hold events for internal application status listeners. Consider increasing value, if the listener events corresponding to appStatus queue are dropped. Increasing this value may result in the driver using more memory.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.scheduler.listenerbus.eventqueue.executorManagement.capacity",
    "section": "Scheduling",
    "defaultVal": "spark.scheduler.listenerbus.eventqueue.capacity",
    "meaning": "Capacity for executorManagement event queue in Spark listener bus, which hold events for internal executor management listeners. Consider increasing value if the listener events corresponding to executorManagement queue are dropped. Increasing this value may result in the driver using more memory.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.scheduler.listenerbus.eventqueue.eventLog.capacity",
    "section": "Scheduling",
    "defaultVal": "spark.scheduler.listenerbus.eventqueue.capacity",
    "meaning": "Capacity for eventLog queue in Spark listener bus, which hold events for Event logging listeners that write events to eventLogs. Consider increasing value if the listener events corresponding to eventLog queue are dropped. Increasing this value may result in the driver using more memory.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.scheduler.listenerbus.eventqueue.streams.capacity",
    "section": "Scheduling",
    "defaultVal": "spark.scheduler.listenerbus.eventqueue.capacity",
    "meaning": "Capacity for streams queue in Spark listener bus, which hold events for internal streaming listener. Consider increasing value if the listener events corresponding to streams queue are dropped. Increasing this value may result in the driver using more memory.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.scheduler.resource.profileMergeConflicts",
    "section": "Scheduling",
    "defaultVal": "false",
    "meaning": "If set to \"true\", Spark will merge ResourceProfiles when different profiles are specified in RDDs that get combined into a single stage. When they are merged, Spark chooses the maximum of each resource and creates a new ResourceProfile. The default of false results in Spark throwing an exception if multiple different ResourceProfiles are found in RDDs going into the same stage.",
    "sinceVersion": "3.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.scheduler.excludeOnFailure.unschedulableTaskSetTimeout",
    "section": "Scheduling",
    "defaultVal": "120s",
    "meaning": "The timeout in seconds to wait to acquire a new executor and schedule a task before aborting a TaskSet which is unschedulable because all executors are excluded due to task failures.",
    "sinceVersion": "2.4.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.standalone.submit.waitAppCompletion",
    "section": "Scheduling",
    "defaultVal": "false",
    "meaning": "If set to true, Spark will merge ResourceProfiles when different profiles are specified in RDDs that get combined into a single stage. When they are merged, Spark chooses the maximum of each resource and creates a new ResourceProfile. The default of false results in Spark throwing an exception if multiple different ResourceProfiles are found in RDDs going into the same stage.",
    "sinceVersion": "3.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.standalone.submit.filterEnvironment",
    "section": "Scheduling",
    "defaultVal": "true",
    "meaning": "In standalone cluster mode, controls whether the client forwards only Spark-related environment variables to the driver, i.e. variables whose name starts with `SPARK_ `, excluding `SPARK_ENV_LOADED `,`SPARK_HOME `,`SPARK_CONF_DIR `,`SPARK_LOCAL_IP `, and `SPARK_LOCAL_HOSTNAME `, matching the REST submission gateway. If set to `false `, the full environment of the submitting process is forwarded to the driver, except `SPARK_LOCAL_IP `and `SPARK_LOCAL_HOSTNAME `, which are never forwarded since they describe the submitting host rather than the worker the driver runs on. This governs the RPC submission gateway, which is what `spark-submit `uses unless `spark.master.rest.enabled `is set to `true ` ; REST submissions filter regardless of this setting.",
    "sinceVersion": "4.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.excludeOnFailure.enabled",
    "section": "Scheduling",
    "defaultVal": "false",
    "meaning": "If set to \"true\", prevent Spark from scheduling tasks on executors that have been excluded due to too many task failures. The algorithm used to exclude executors and nodes can be further controlled by the other \"spark.excludeOnFailure\" configuration options. This config will be overridden by \"spark.excludeOnFailure.application.enabled\" and \"spark.excludeOnFailure.taskAndStage.enabled\" to specify exclusion enablement on individual levels.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-task-blacklist"
  },
  {
    "key": "spark.excludeOnFailure.application.enabled",
    "section": "Scheduling",
    "defaultVal": "false",
    "meaning": "If set to \"true\", enables excluding executors for the entire application due to too many task failures and prevent Spark from scheduling tasks on them. This config overrides \"spark.excludeOnFailure.enabled\".",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.excludeOnFailure.taskAndStage.enabled",
    "section": "Scheduling",
    "defaultVal": "false",
    "meaning": "If set to \"true\", enables excluding executors on a task set level due to too many task failures and prevent Spark from scheduling tasks on them. This config overrides \"spark.excludeOnFailure.enabled\".",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.excludeOnFailure.timeout",
    "section": "Scheduling",
    "defaultVal": "1h",
    "meaning": "(Experimental) How long a node or executor is excluded for the entire application, before it is unconditionally removed from the excludelist to attempt running new tasks.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.excludeOnFailure.task.maxTaskAttemptsPerExecutor",
    "section": "Scheduling",
    "defaultVal": "1",
    "meaning": "(Experimental) For a given task, how many times it can be retried on one executor before the executor is excluded for that task.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.excludeOnFailure.task.maxTaskAttemptsPerNode",
    "section": "Scheduling",
    "defaultVal": "2",
    "meaning": "(Experimental) For a given task, how many times it can be retried on one node, before the entire node is excluded for that task.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.excludeOnFailure.stage.maxFailedTasksPerExecutor",
    "section": "Scheduling",
    "defaultVal": "2",
    "meaning": "(Experimental) How many different tasks must fail on one executor, within one stage, before the executor is excluded for that stage.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.excludeOnFailure.stage.maxFailedExecutorsPerNode",
    "section": "Scheduling",
    "defaultVal": "2",
    "meaning": "(Experimental) How many different executors are marked as excluded for a given stage, before the entire node is marked as failed for the stage.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.excludeOnFailure.application.maxFailedTasksPerExecutor",
    "section": "Scheduling",
    "defaultVal": "2",
    "meaning": "(Experimental) How many different tasks must fail on one executor, in successful task sets, before the executor is excluded for the entire application. Excluded executors will be automatically added back to the pool of available resources after the timeout specified by `spark.excludeOnFailure.timeout ` . Note that with dynamic allocation, though, the executors may get marked as idle and be reclaimed by the cluster manager.",
    "sinceVersion": "2.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.excludeOnFailure.application.maxFailedExecutorsPerNode",
    "section": "Scheduling",
    "defaultVal": "2",
    "meaning": "(Experimental) How many different executors must be excluded for the entire application, before the node is excluded for the entire application. Excluded nodes will be automatically added back to the pool of available resources after the timeout specified by `spark.excludeOnFailure.timeout ` . Note that with dynamic allocation, though, the executors on the node may get marked as idle and be reclaimed by the cluster manager.",
    "sinceVersion": "2.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.excludeOnFailure.killExcludedExecutors",
    "section": "Scheduling",
    "defaultVal": "false",
    "meaning": "(Experimental) If set to \"true\", allow Spark to automatically kill the executors when they are excluded on fetch failure or excluded for the entire application, as controlled by spark.killExcludedExecutors.application.*. Note that, when an entire node is added excluded, all of the executors on that node will be killed.",
    "sinceVersion": "2.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.excludeOnFailure.application.fetchFailure.enabled",
    "section": "Scheduling",
    "defaultVal": "false",
    "meaning": "(Experimental) If set to \"true\", Spark will exclude the executor immediately when a fetch failure happens. If external shuffle service is enabled, then the whole node will be excluded.",
    "sinceVersion": "2.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.speculation",
    "section": "Scheduling",
    "defaultVal": "false",
    "meaning": "If set to \"true\", performs speculative execution of tasks. This means if one or more tasks are running slowly in a stage, they will be re-launched.",
    "sinceVersion": "0.6.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-speculation"
  },
  {
    "key": "spark.speculation.interval",
    "section": "Scheduling",
    "defaultVal": "100ms",
    "meaning": "How often Spark will check for tasks to speculate.",
    "sinceVersion": "0.6.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.speculation.multiplier",
    "section": "Scheduling",
    "defaultVal": "3",
    "meaning": "How many times slower a task is than the median to be considered for speculation.",
    "sinceVersion": "0.6.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-speculation"
  },
  {
    "key": "spark.speculation.quantile",
    "section": "Scheduling",
    "defaultVal": "0.9",
    "meaning": "Fraction of tasks which must be complete before speculation is enabled for a particular stage.",
    "sinceVersion": "0.6.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-speculation"
  },
  {
    "key": "spark.speculation.minTaskRuntime",
    "section": "Scheduling",
    "defaultVal": "100ms",
    "meaning": "Minimum amount of time a task runs before being considered for speculation. This can be used to avoid launching speculative copies of tasks that are very short.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.speculation.task.duration.threshold",
    "section": "Scheduling",
    "defaultVal": "None",
    "meaning": "Task duration after which scheduler would try to speculative run the task. If provided, tasks would be speculatively run if current stage contains less tasks than or equal to the number of slots on a single executor and the task is taking longer time than the threshold. This config helps speculate stage with very few tasks. Regular speculation configs may also apply if the executor slots are large enough. E.g. tasks might be re-launched if there are enough successful runs even though the threshold hasn't been reached. The number of slots is the maximum number of concurrent tasks per executor for the stage's resource profile, computed from the executor cores and the task cpus amount (which may be fractional), or 1 when the executor cores are not known. Default unit is milliseconds, unless otherwise specified.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.speculation.efficiency.processRateMultiplier",
    "section": "Scheduling",
    "defaultVal": "0.75",
    "meaning": "A multiplier that used when evaluating inefficient tasks. The higher the multiplier is, the more tasks will be possibly considered as inefficient.",
    "sinceVersion": "3.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.speculation.efficiency.longRunTaskFactor",
    "section": "Scheduling",
    "defaultVal": "2",
    "meaning": "A task will be speculated anyway as long as its duration has exceeded the value of multiplying the factor and the time threshold (either be `spark.speculation.multiplier `* successfulTaskDurations.median or `spark.speculation.minTaskRuntime ` ) regardless of it's data process rate is good or not. This avoids missing the inefficient tasks when task slow isn't related to data process rate.",
    "sinceVersion": "3.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.speculation.efficiency.enabled",
    "section": "Scheduling",
    "defaultVal": "true",
    "meaning": "When set to true, spark will evaluate the efficiency of task processing through the stage task metrics or its duration, and only need to speculate the inefficient tasks. A task is inefficient when 1)its data process rate is less than the average data process rate of all successful tasks in the stage multiplied by a multiplier or 2)its duration has exceeded the value of multiplying `spark.speculation.efficiency.longRunTaskFactor `and the time threshold (either be `spark.speculation.multiplier `* successfulTaskDurations.median or `spark.speculation.minTaskRuntime ` ).",
    "sinceVersion": "3.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.task.cpus",
    "section": "Scheduling",
    "defaultVal": "1",
    "meaning": "Number of cores to allocate for each task. This can also be set to a fractional value, either below 1 (e.g. `0.2 `) to allow multiple tasks to share a CPU core, or above 1 (e.g.`1.5 `). In either case the number of tasks that can run concurrently on an executor is `floor(executor cores / spark.task.cpus)` .",
    "sinceVersion": "0.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.task.resource.{resourceName}.amount",
    "section": "Scheduling",
    "defaultVal": "1",
    "meaning": "Amount of a particular resource type to allocate for each task, note that this can be a double. If this is specified you must also provide the executor config `spark.executor.resource.{resourceName}.amount ` and any corresponding discovery configs so that your executors are created with that resource type. In addition to whole amounts, a fractional amount (for example, 0.25, which means 1/4th of a resource) may be specified. Fractional amounts must be less than or equal to 0.5, or in other words, the minimum amount of resource sharing is 2 tasks per resource. Additionally, fractional amounts are floored in order to assign resource slots (e.g. a 0.2222 configuration, or 1/0.2222 slots will become 4 tasks/resource, not 5).",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.task.maxFailures",
    "section": "Scheduling",
    "defaultVal": "4",
    "meaning": "Number of continuous failures of any particular task before giving up on the job. The total number of failures spread across different tasks will not cause the job to fail; a particular task has to fail this number of attempts continuously. If any attempt succeeds, the failure count for the task will be reset. Should be greater than or equal to 1. Number of allowed retries = this value - 1.",
    "sinceVersion": "0.8.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-task-blacklist"
  },
  {
    "key": "spark.task.reaper.enabled",
    "section": "Scheduling",
    "defaultVal": "false",
    "meaning": "Enables monitoring of killed / interrupted tasks. When set to true, any task which is killed will be monitored by the executor until that task actually finishes executing. See the other `spark.task.reaper.*` configurations for details on how to control the exact behavior of this monitoring. When set to false (the default), task killing will use an older code path which lacks such monitoring.",
    "sinceVersion": "2.0.3",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.task.reaper.pollingInterval",
    "section": "Scheduling",
    "defaultVal": "10s",
    "meaning": "When `spark.task.reaper.enabled = true `, this setting controls the frequency at which executors will poll the status of killed tasks. If a killed task is still running when polled then a warning will be logged and, by default, a thread-dump of the task will be logged (this thread dump can be disabled via the `spark.task.reaper.threadDump ` setting, which is documented below).",
    "sinceVersion": "2.0.3",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.task.reaper.threadDump",
    "section": "Scheduling",
    "defaultVal": "true",
    "meaning": "When `spark.task.reaper.enabled = true ` , this setting controls whether task thread dumps are logged during periodic polling of killed tasks. Set this to false to disable collection of thread dumps.",
    "sinceVersion": "2.0.3",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.task.reaper.killTimeout",
    "section": "Scheduling",
    "defaultVal": "-1",
    "meaning": "When `spark.task.reaper.enabled = true ` , this setting specifies a timeout after which the executor JVM will kill itself if a killed task has not stopped running. The default value, -1, disables this mechanism and prevents the executor from self-destructing. The purpose of this setting is to act as a safety-net to prevent runaway noncancellable tasks from rendering an executor unusable.",
    "sinceVersion": "2.0.3",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.stage.maxConsecutiveAttempts",
    "section": "Scheduling",
    "defaultVal": "4",
    "meaning": "Number of consecutive stage attempts allowed before a stage is aborted.",
    "sinceVersion": "2.2.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-task-blacklist"
  },
  {
    "key": "spark.stage.ignoreDecommissionFetchFailure",
    "section": "Scheduling",
    "defaultVal": "true",
    "meaning": "Whether ignore stage fetch failure caused by executor decommission when count `spark.stage.maxConsecutiveAttempts `",
    "sinceVersion": "3.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.barrier.sync.timeout",
    "section": "Barrier Execution Mode",
    "defaultVal": "365d",
    "meaning": "The timeout in seconds for each `barrier()`call from a barrier task. If the coordinator didn't receive all the sync messages from barrier tasks within the configured time, throw a SparkException to fail all the tasks. The default value is set to 31536000(3600 * 24 * 365) so the `barrier()` call shall wait for one year.",
    "sinceVersion": "2.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.scheduler.barrier.maxConcurrentTasksCheck.interval",
    "section": "Barrier Execution Mode",
    "defaultVal": "15s",
    "meaning": "Time in seconds to wait between a max concurrent tasks check failure and the next check. A max concurrent tasks check ensures the cluster can launch more concurrent tasks than required by a barrier stage on job submitted. The check can fail in case a cluster has just started and not enough executors have registered, so we wait for a little while and try to perform the check again. If the check fails more than a configured max failure times for a job then fail current job submission. Note this config only applies to jobs that contain one or more barrier stages, we won't perform the check on non-barrier jobs.",
    "sinceVersion": "2.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.scheduler.barrier.maxConcurrentTasksCheck.maxFailures",
    "section": "Barrier Execution Mode",
    "defaultVal": "40",
    "meaning": "Number of max concurrent tasks check failures allowed before fail a job submission. A max concurrent tasks check ensures the cluster can launch more concurrent tasks than required by a barrier stage on job submitted. The check can fail in case a cluster has just started and not enough executors have registered, so we wait for a little while and try to perform the check again. If the check fails more than a configured max failure times for a job then fail current job submission. Note this config only applies to jobs that contain one or more barrier stages, we won't perform the check on non-barrier jobs.",
    "sinceVersion": "2.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.dynamicAllocation.enabled",
    "section": "Dynamic Allocation",
    "defaultVal": "false",
    "meaning": "Whether to use dynamic resource allocation, which scales the number of executors registered with this application up and down based on the workload. For more detail, see the description here . This requires one of the following conditions: 1) enabling external shuffle service through `spark.shuffle.service.enabled `, or 2) enabling shuffle tracking through `spark.dynamicAllocation.shuffleTracking.enabled `, or 3) enabling shuffle blocks decommission through `spark.decommission.enabled `and `spark.storage.decommission.shuffleBlocks.enabled `, or 4) (Experimental) configuring `spark.shuffle.sort.io.plugin.class `to use a custom `ShuffleDataIO `who's `ShuffleDriverComponents `supports reliable storage. The following configurations are also relevant:`spark.dynamicAllocation.minExecutors `,`spark.dynamicAllocation.maxExecutors `, and `spark.dynamicAllocation.initialExecutors ` `spark.dynamicAllocation.executorAllocationRatio `",
    "sinceVersion": "1.2.0",
    "mutability": "JVM / Deploy-Time",
    "deepDiveId": "conf-dynamic-allocation"
  },
  {
    "key": "spark.dynamicAllocation.executorIdleTimeout",
    "section": "Dynamic Allocation",
    "defaultVal": "60s",
    "meaning": "If dynamic allocation is enabled and an executor has been idle for more than this duration, the executor will be removed. For more detail, see this description .",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.dynamicAllocation.cachedExecutorIdleTimeout",
    "section": "Dynamic Allocation",
    "defaultVal": "infinity",
    "meaning": "If dynamic allocation is enabled and an executor which has cached data blocks has been idle for more than this duration, the executor will be removed. For more details, see this description .",
    "sinceVersion": "1.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.dynamicAllocation.initialExecutors",
    "section": "Dynamic Allocation",
    "defaultVal": "spark.dynamicAllocation.minExecutors",
    "meaning": "Initial number of executors to run if dynamic allocation is enabled. If `--num-executors `(or `spark.executor.instances ` ) is set and larger than this value, it will be used as the initial number of executors.",
    "sinceVersion": "1.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.dynamicAllocation.maxExecutors",
    "section": "Dynamic Allocation",
    "defaultVal": "infinity",
    "meaning": "Upper bound for the number of executors if dynamic allocation is enabled.",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.dynamicAllocation.minExecutors",
    "section": "Dynamic Allocation",
    "defaultVal": "0",
    "meaning": "Lower bound for the number of executors if dynamic allocation is enabled.",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.dynamicAllocation.executorAllocationRatio",
    "section": "Dynamic Allocation",
    "defaultVal": "1",
    "meaning": "By default, the dynamic allocation will request enough executors to maximize the parallelism according to the number of tasks to process. While this minimizes the latency of the job, with small tasks this setting can waste a lot of resources due to executor allocation overhead, as some executor might not even do any work. This setting allows to set a ratio that will be used to reduce the number of executors w.r.t. full parallelism. Defaults to 1.0 to give maximum parallelism. 0.5 will divide the target number of executors by 2 The target number of executors computed by the dynamicAllocation can still be overridden by the `spark.dynamicAllocation.minExecutors `and `spark.dynamicAllocation.maxExecutors ` settings",
    "sinceVersion": "2.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.dynamicAllocation.schedulerBacklogTimeout",
    "section": "Dynamic Allocation",
    "defaultVal": "1s",
    "meaning": "If dynamic allocation is enabled and there have been pending tasks backlogged for more than this duration, new executors will be requested. For more detail, see this description .",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.dynamicAllocation.sustainedSchedulerBacklogTimeout",
    "section": "Dynamic Allocation",
    "defaultVal": "schedulerBacklogTimeout",
    "meaning": "Same as `spark.dynamicAllocation.schedulerBacklogTimeout ` , but used only for subsequent executor requests. For more detail, see this description .",
    "sinceVersion": "1.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.dynamicAllocation.shuffleTracking.enabled",
    "section": "Dynamic Allocation",
    "defaultVal": "true",
    "meaning": "Enables shuffle file tracking for executors, which allows dynamic allocation without the need for an external shuffle service. This option will try to keep alive executors that are storing shuffle data for active jobs.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-dynamic-allocation"
  },
  {
    "key": "spark.dynamicAllocation.shuffleTracking.timeout",
    "section": "Dynamic Allocation",
    "defaultVal": "infinity",
    "meaning": "When shuffle tracking is enabled, controls the timeout for executors that are holding shuffle data. The default value means that Spark will rely on the shuffles being garbage collected to be able to release executors. If for some reason garbage collection is not cleaning up shuffles quickly enough, this option can be used to control when to time out executors even when they are storing shuffle data.",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.{driver|executor}.rpc.io.serverThreads",
    "section": "Thread Configurations",
    "defaultVal": "Fall back on spark.rpc.io.serverThreads",
    "meaning": "Number of threads used in the server thread pool",
    "sinceVersion": "1.6.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.{driver|executor}.rpc.io.clientThreads",
    "section": "Thread Configurations",
    "defaultVal": "Fall back on spark.rpc.io.clientThreads",
    "meaning": "Number of threads used in the client thread pool",
    "sinceVersion": "1.6.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.{driver|executor}.rpc.netty.dispatcher.numThreads",
    "section": "Thread Configurations",
    "defaultVal": "Fall back on spark.rpc.netty.dispatcher.numThreads",
    "meaning": "Number of threads used in RPC message dispatcher thread pool",
    "sinceVersion": "3.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.api.mode",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "classic",
    "meaning": "For Spark Classic applications, specify whether to automatically use Spark Connect by running a local Spark Connect server. The value can be `classic `or `connect ` .",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-spark-connect"
  },
  {
    "key": "spark.connect.grpc.binding.address",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "(none)",
    "meaning": "Address for Spark Connect server to bind.",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.connect.grpc.binding.port",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "15002",
    "meaning": "Port for Spark Connect server to bind.",
    "sinceVersion": "3.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.connect.grpc.port.maxRetries",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "0",
    "meaning": "The max port retry attempts for the gRPC server binding. By default, it's set to 0, and the server will fail fast in case of port conflicts.",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.connect.grpc.interceptor.classes",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "(none)",
    "meaning": "Comma separated list of class names that must implement the `io.grpc.ServerInterceptor `interface. When authentication is enabled these interceptors run after it, so they only see calls that have already been authenticated and cannot supply the `Authorization ` header themselves.",
    "sinceVersion": "3.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.connect.grpc.arrow.maxBatchSize",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "4m",
    "meaning": "When using Apache Arrow, limit the maximum size of one arrow batch that can be sent from server side to client side. Currently, we conservatively use 70% of it because the size is not accurate but estimated.",
    "sinceVersion": "3.4.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-spark-connect"
  },
  {
    "key": "spark.connect.grpc.maxInboundMessageSize",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "134217728",
    "meaning": "Sets the maximum inbound message size for the gRPC requests. Requests with a larger payload will fail.",
    "sinceVersion": "3.4.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-spark-connect"
  },
  {
    "key": "spark.connect.grpc.keepAlive.enabled",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "true",
    "meaning": "Whether the server sends gRPC/HTTP2 keepalive PINGs to detect and terminate silently-dead client connections. Can be turned off as an escape hatch, e.g. if it interacts badly with a particular network path, or a server environment is prone to stalls (long GC pauses, etc.) long enough to trip false-positive disconnects.",
    "sinceVersion": "4.3.0",
    "mutability": "App / SparkConf",
    "deepDiveId": "conf-spark-connect"
  },
  {
    "key": "spark.connect.grpc.keepAlive.time",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "60s",
    "meaning": "Sets the time the server waits for the connection to be idle before sending a gRPC/HTTP2 keepalive PING, to detect and terminate a silently-dead connection (e.g. after a NAT gateway or load balancer drops an idle connection mapping without closing the socket). The server separately tolerates client-sent keepalive PINGs no more often than every 10s regardless of this setting; a client configured with `grpc_keepalive_time_ms ` below that floor will have its connection torn down as \"too_many_pings\".",
    "sinceVersion": "4.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.connect.grpc.keepAlive.timeout",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "20s",
    "meaning": "Sets how long the server waits for a keepalive PING ack before considering the connection dead.",
    "sinceVersion": "4.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.connect.extensions.relation.classes",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "(none)",
    "meaning": "Comma separated list of classes that implement the trait `org.apache.spark.sql.connect.plugin.RelationPlugin ` to support custom Relation types in proto.",
    "sinceVersion": "3.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.connect.extensions.expression.classes",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "(none)",
    "meaning": "Comma separated list of classes that implement the trait `org.apache.spark.sql.connect.plugin.ExpressionPlugin ` to support custom Expression types in proto.",
    "sinceVersion": "3.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.connect.extensions.command.classes",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "(none)",
    "meaning": "Comma separated list of classes that implement the trait `org.apache.spark.sql.connect.plugin.CommandPlugin ` to support custom Command types in proto.",
    "sinceVersion": "3.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.connect.ml.backend.classes",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "(none)",
    "meaning": "Comma separated list of classes that implement the trait `org.apache.spark.sql.connect.plugin.MLBackendPlugin ` to replace the specified Spark ML operators with a backend-specific implementation.",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.connect.jvmStacktrace.maxSize",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "1024",
    "meaning": "Sets the maximum stack trace size to display when `spark.sql.pyspark.jvmStacktrace.enabled ` is true.",
    "sinceVersion": "3.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.sql.connect.ui.retainedSessions",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "200",
    "meaning": "The number of client sessions kept in the Spark Connect UI history.",
    "sinceVersion": "3.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.sql.connect.ui.retainedStatements",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "200",
    "meaning": "The number of statements kept in the Spark Connect UI history.",
    "sinceVersion": "3.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.sql.connect.enrichError.enabled",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "true",
    "meaning": "When true, it enriches errors with full exception messages and optionally server-side stacktrace on the client side via an additional RPC.",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.sql.connect.serverStacktrace.enabled",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "true",
    "meaning": "When true, it sets the server-side stacktrace in the user-facing Spark exception.",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.connect.grpc.maxMetadataSize",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "1024",
    "meaning": "Sets the maximum size of metadata fields. For instance, it restricts metadata fields in `ErrorInfo `.",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.connect.progress.reportInterval",
    "section": "Spark Connect: Server Configuration",
    "defaultVal": "2s",
    "meaning": "The interval at which the progress of a query is reported to the client. If the value is set to a negative value the progress reports will be disabled.",
    "sinceVersion": "4.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.sql.adaptive.advisoryPartitionSizeInBytes",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(value of spark.sql.adaptive.shuffle.targetPostShuffleInputSize )",
    "meaning": "The advisory size in bytes of the shuffle partition during adaptive optimization (when spark.sql.adaptive.enabled is true). It takes effect when Spark coalesces small shuffle partitions or splits skewed shuffle partition.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-aqe-enabled"
  },
  {
    "key": "spark.sql.adaptive.autoBroadcastJoinThreshold",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "Configures the maximum size in bytes for a table that will be broadcast to all worker nodes when performing a join. By setting this value to -1 broadcasting can be disabled. The default value is same with spark.sql.autoBroadcastJoinThreshold. Note that, this config is used only in adaptive framework.",
    "sinceVersion": "3.2.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-auto-broadcast"
  },
  {
    "key": "spark.sql.adaptive.coalescePartitions.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true and 'spark.sql.adaptive.enabled' is true, Spark will coalesce contiguous shuffle partitions according to the target size (specified by 'spark.sql.adaptive.advisoryPartitionSizeInBytes'), to avoid too many small tasks.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-aqe-enabled"
  },
  {
    "key": "spark.sql.adaptive.coalescePartitions.initialPartitionNum",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "The initial number of shuffle partitions before coalescing. If not set, it equals to spark.sql.shuffle.partitions. This configuration only has an effect when 'spark.sql.adaptive.enabled' and 'spark.sql.adaptive.coalescePartitions.enabled' are both true.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.adaptive.coalescePartitions.maxReducerPartitionsPerTask",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "2147483647",
    "meaning": "The maximum number of contiguous reducer partitions that may be coalesced into a single task. This puts a hard limit on the reducer-partition fan-in of a coalesced shuffle task, independent of the advisory partition size.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.adaptive.coalescePartitions.minPartitionSize",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "1MB",
    "meaning": "The minimum size of shuffle partitions after coalescing. This is useful when the adaptively calculated target size is too small during partition coalescing.",
    "sinceVersion": "3.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.adaptive.coalescePartitions.parallelismFirst",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, Spark does not respect the target size specified by 'spark.sql.adaptive.advisoryPartitionSizeInBytes' (default 64MB) when coalescing contiguous shuffle partitions, but adaptively calculate the target size according to the default parallelism of the Spark cluster. The calculated size is usually smaller than the configured target size. This is to maximize the parallelism and avoid performance regressions when enabling adaptive query execution. It's recommended to set this config to false on a busy cluster to make resource utilization more efficient (not many small tasks).",
    "sinceVersion": "3.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.adaptive.convertSortMergeJoinToShuffledHashJoin.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, Spark converts a sort merge join to a shuffled hash join during adaptive execution when the build side's materialized per-partition sizes are all within spark.sql.adaptive.maxShuffledHashJoinLocalMapThreshold (which additionally requires spark.sql.adaptive.advisoryPartitionSizeInBytes to not be larger than it). This is the master switch for the conversion. By default it only looks through the join's own required sort to reach a direct input shuffle; set spark.sql.adaptive.convertSortMergeJoinToShuffledHashJoin.lookThroughOperators.enabled to true to also look through non-shuffle operators (aggregate, project, filter, window, etc.) sitting between the join and its input shuffle.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.adaptive.convertSortMergeJoinToShuffledHashJoin.lookThroughOperators.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, the sort merge join to shuffled hash join conversion (see spark.sql.adaptive.convertSortMergeJoinToShuffledHashJoin.enabled) additionally looks through non-shuffle operators (aggregate, project, filter, window, etc.) sitting between the join and its input shuffle, instead of only the join's own required sort. Has no effect unless spark.sql.adaptive.convertSortMergeJoinToShuffledHashJoin.enabled is true.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.adaptive.convertSortMergeJoinToShuffledHashJoin.minWideningFactor",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "1.0",
    "meaning": "The lower bound applied to the row-widening factor used when the sort-merge-join to shuffled-hash-join conversion bounds a build side's shuffled hash map size. The factor scales the input shuffle bytes by the estimated per-row size growth of the operators between the join and its shuffle; a larger lower bound is more conservative and makes the conversion less likely when statistics may under-estimate the build size. Must be positive.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.adaptive.costEvaluator.countLocalSort.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(value of spark.sql.adaptive.convertSortMergeJoinToShuffledHashJoin.lookThroughOperators.enabled )",
    "meaning": "When true, the default AQE cost evaluator also counts the number of local sorts as a lower-priority tiebreaker below the number of shuffles. This lets adaptive execution prefer a plan with fewer local sorts among plans with the same number of shuffles, for example a shuffled hash join that spark.sql.adaptive.convertSortMergeJoinToShuffledHashJoin.enabled produced from a sort merge join when the conversion does not push extra sorts elsewhere. Defaults to spark.sql.adaptive.convertSortMergeJoinToShuffledHashJoin.lookThroughOperators.enabled so that it is enabled together with the look-through conversion.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.adaptive.customCostEvaluatorClass",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "The custom cost evaluator class to be used for adaptive execution. If not being set, Spark will use its own SimpleCostEvaluator by default.",
    "sinceVersion": "3.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.adaptive.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, enable adaptive query execution, which re-optimizes the query plan in the middle of query execution, based on accurate runtime statistics.",
    "sinceVersion": "1.6.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-aqe-enabled"
  },
  {
    "key": "spark.sql.adaptive.forceOptimizeSkewedJoin",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, force enable OptimizeSkewedJoin even if it introduces extra shuffle.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.adaptive.localShuffleReader.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true and 'spark.sql.adaptive.enabled' is true, Spark tries to use local shuffle reader to read the shuffle data when the shuffle partitioning is not needed, for example, after converting sort-merge join to broadcast-hash join.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.adaptive.maxShuffledHashJoinLocalMapThreshold",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "0b",
    "meaning": "Configures the maximum size in bytes per partition that can be allowed to build local hash map. If this value is not smaller than spark.sql.adaptive.advisoryPartitionSizeInBytes and all the partition size are not larger than this config, join selection prefer to use shuffled hash join instead of sort merge join regardless of the value of spark.sql.join.preferSortMergeJoin.",
    "sinceVersion": "3.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.adaptive.optimizeSkewsInRebalancePartitions.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true and 'spark.sql.adaptive.enabled' is true, Spark will optimize the skewed shuffle partitions in RebalancePartitions and split them to smaller ones according to the target size (specified by 'spark.sql.adaptive.advisoryPartitionSizeInBytes'), to avoid data skew.",
    "sinceVersion": "3.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.adaptive.optimizer.excludedRules",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "Configures a list of rules to be disabled in the adaptive optimizer, in which the rules are specified by their rule names and separated by comma. The optimizer will log the rules that have indeed been excluded.",
    "sinceVersion": "3.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.adaptive.rebalancePartitionsSmallPartitionFactor",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "0.2",
    "meaning": "A partition will be merged during splitting if its size is small than this factor multiply spark.sql.adaptive.advisoryPartitionSizeInBytes.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.adaptive.skewJoin.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true and 'spark.sql.adaptive.enabled' is true, Spark dynamically handles skew in shuffled join (sort-merge and shuffled hash) by splitting (and replicating if needed) skewed partitions.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-aqe-skew"
  },
  {
    "key": "spark.sql.adaptive.skewJoin.skewedPartitionFactor",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "5.0",
    "meaning": "A partition is considered as skewed if its size is larger than this factor multiplying the median partition size and also larger than 'spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes'",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-aqe-skew"
  },
  {
    "key": "spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "256MB",
    "meaning": "A partition is considered as skewed if its size in bytes is larger than this threshold and also larger than 'spark.sql.adaptive.skewJoin.skewedPartitionFactor' multiplying the median partition size. Ideally this config should be set larger than 'spark.sql.adaptive.advisoryPartitionSizeInBytes'.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-aqe-skew"
  },
  {
    "key": "spark.sql.allowNamedFunctionArguments",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "If true, Spark will turn on support for named parameters for all functions that has it implemented.",
    "sinceVersion": "3.5.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.ansi.doubleQuotedIdentifiers",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true and 'spark.sql.ansi.enabled' is true, Spark SQL reads literals enclosed in double quoted (\") as identifiers. When false they are read as string literals.",
    "sinceVersion": "3.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.ansi.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, Spark SQL uses an ANSI compliant dialect instead of being Hive compliant. For example, Spark will throw an exception at runtime instead of returning null results when the inputs to a SQL operator/function are invalid. For full details of this dialect, you can find them in the section \"ANSI Compliance\" of Spark's documentation. Some ANSI dialect features may be not from the ANSI SQL standard directly, but their behaviors align with ANSI SQL's style",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.ansi.enforceReservedKeywords",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true and 'spark.sql.ansi.enabled' is true, the Spark SQL parser enforces the ANSI reserved keywords and forbids SQL queries that use reserved keywords as alias names and/or identifiers for table, view, function, etc.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.ansi.relationPrecedence",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true and 'spark.sql.ansi.enabled' is true, JOIN takes precedence over comma when combining relation. For example, `t1, t2 JOIN t3 `should result to `t1 X (t2 X t3)`. If the config is false, the result is `(t1 X t2) X t3 ` .",
    "sinceVersion": "3.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.autoBroadcastJoinThreshold",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "10MB",
    "meaning": "Configures the maximum size in bytes for a table that will be broadcast to all worker nodes when performing a join. By setting this value to -1 broadcasting can be disabled.",
    "sinceVersion": "1.1.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-auto-broadcast"
  },
  {
    "key": "spark.sql.avro.compression.codec",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "snappy",
    "meaning": "Compression codec used in writing of AVRO files. Supported codecs: uncompressed, deflate, snappy, bzip2, xz and zstandard. Default codec is snappy.",
    "sinceVersion": "2.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.avro.deflate.level",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "-1",
    "meaning": "Compression level for the deflate codec used in writing of AVRO files. Valid value must be in the range of from 1 to 9 inclusive or -1. The default value is -1 which corresponds to 6 level in the current implementation.",
    "sinceVersion": "2.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.avro.filterPushdown.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, enable filter pushdown to Avro datasource.",
    "sinceVersion": "3.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.avro.xz.level",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "6",
    "meaning": "Compression level for the xz codec used in writing of AVRO files. Valid value must be in the range of from 1 to 9 inclusive The default value is 6.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.avro.zstandard.bufferPool.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "If true, enable buffer pool of ZSTD JNI library when writing of AVRO files",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.avro.zstandard.level",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "3",
    "meaning": "Compression level for the zstandard codec used in writing of AVRO files.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.binaryOutputStyle",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "The output style used display binary data. Valid values are 'UTF-8', 'BASIC', 'BASE64', 'HEX', and 'HEX_DISCRETE'.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.broadcastTimeout",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "300",
    "meaning": "Timeout in seconds for the broadcast wait time in broadcast joins.",
    "sinceVersion": "1.3.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-broadcast-timeout"
  },
  {
    "key": "spark.sql.bucketing.coalesceBucketsInJoin.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, if two bucketed tables with the different number of buckets are joined, the side with a bigger number of buckets will be coalesced to have the same number of buckets as the other side. Bigger number of buckets is divisible by the smaller number of buckets. Bucket coalescing is applied to sort-merge joins and shuffled hash join. Note: Coalescing bucketed table can avoid unnecessary shuffling in join, but it also reduces parallelism and could possibly cause OOM for shuffled hash join.",
    "sinceVersion": "3.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.bucketing.coalesceBucketsInJoin.maxBucketRatio",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "4",
    "meaning": "The ratio of the number of two buckets being coalesced should be less than or equal to this value for bucket coalescing to be applied. This configuration only has an effect when 'spark.sql.bucketing.coalesceBucketsInJoin.enabled' is set to true.",
    "sinceVersion": "3.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.catalog.spark_catalog",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "builtin",
    "meaning": "A catalog implementation that will be used as the v2 interface to Spark's built-in v1 catalog: spark_catalog. This catalog shares its identifier namespace with the spark_catalog and must be consistent with it; for example, if a table can be loaded by the spark_catalog, this catalog must also return the table metadata. To delegate operations to the spark_catalog, implementations can extend 'CatalogExtension'. The value should be either 'builtin' which represents the spark's builit-in V2SessionCatalog, or a fully qualified class name of the catalog implementation.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.cbo.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Enables CBO for estimation of plan statistics when set true.",
    "sinceVersion": "2.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.cbo.joinReorder.dp.star.filter",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Applies star-join filter heuristics to cost based join enumeration.",
    "sinceVersion": "2.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.cbo.joinReorder.dp.threshold",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "12",
    "meaning": "The maximum number of joined nodes allowed in the dynamic programming algorithm.",
    "sinceVersion": "2.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.cbo.joinReorder.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Enables join reorder in CBO.",
    "sinceVersion": "2.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.cbo.planStats.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, the logical plan will fetch row counts and column statistics from catalog.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.cbo.starSchemaDetection",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, it enables join reordering based on star schema detection.",
    "sinceVersion": "2.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.charAsVarchar",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, Spark replaces CHAR type with VARCHAR type in CREATE/REPLACE/ALTER TABLE commands, so that newly created/updated tables will not have CHAR type columns/fields. Existing tables with CHAR type columns/fields are not affected by this config.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.chunkBase64String.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Whether to truncate string generated by the `Base64 ` function. When true, base64 strings generated by the base64 function are chunked into lines of at most 76 characters. When false, the base64 strings are not chunked.",
    "sinceVersion": "3.5.2",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.classic.shuffleDependency.fileCleanup.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When enabled, shuffle files will be cleaned up at the end of classic SQL executions. Note that this cleanup may cause stage retries and regenerate shuffle files if the same dataframe reference is executed again.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.cli.print.header",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When set to true, spark-sql CLI prints the names of the columns in query output.",
    "sinceVersion": "3.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.collation.allowInMapKeys",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Allow for non-UTF8_BINARY collated strings inside of map's keys",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.columnNameOfCorruptRecord",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "_corrupt_record",
    "meaning": "The name of internal column for storing raw/un-parsed JSON and CSV records that fail to parse.",
    "sinceVersion": "1.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.connect.shuffleDependency.fileCleanup.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(value of spark.sql.shuffleDependency.fileCleanup.enabled )",
    "meaning": "When enabled, shuffle files will be cleaned up at the end of Spark Connect SQL executions.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.connect.streaming.foreachBatch.useClonedSession",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, the DataFrame passed to a Python foreachBatch function under Spark Connect is bound to the streaming query's own session, which is a clone of the session that started the query, matching classic foreachBatch. This runs the batch under the configuration the streaming engine pins on the clone rather than the root session's. Set to false to restore the previous behavior, where the batch DataFrame is bound to the root session: this lets it be combined with the root session inside the function, but the batch no longer runs under the stream session's configuration.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.csv.filterPushdown.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, enable filter pushdown to CSV datasource.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.datetime.java8API.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "If the configuration property is set to true, java.time.Instant and java.time.LocalDate classes of Java 8 API are used as external types for Catalyst's TimestampType and DateType. If it is set to false, java.sql.Timestamp and java.sql.Date are used for the same purpose.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.debug.maxToStringFields",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "25",
    "meaning": "Maximum number of fields of sequence-like entries can be converted to strings in debug output. Any elements beyond the limit will be dropped and replaced by a \"... N more fields\" placeholder.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.defaultCacheStorageLevel",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "MEMORY_AND_DISK",
    "meaning": "The default storage level of `dataset.cache()`,`catalog.cacheTable()`and sql query `CACHE TABLE t ` .",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.defaultCatalog",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "spark_catalog",
    "meaning": "Name of the default catalog. This will be the current catalog if users have not explicitly set the current catalog yet.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.defaultPath",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "",
    "meaning": "Default SQL PATH used when no SET PATH has been issued in the session; this is also the value to which `SET PATH = DEFAULT_PATH `expands. Accepts the full SET PATH grammar; an inner DEFAULT_PATH token resolves to the spark-builtin default ordering. The PATH keyword is not allowed in this conf value. When empty, the spark-builtin default ordering controlled by `spark.sql.functionResolution.sessionOrder ` applies. Validated for syntax at set time; redundant entries are tolerated (lookup uses first-match resolution). The interactive SET PATH form still rejects static duplicates as a typo guard.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.dropTableOnView.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, DROP TABLE command will work on VIEW as well.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.error.messageFormat",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "PRETTY",
    "meaning": "When PRETTY, the error message consists of textual representation of error class, message and query context. Stack traces are only shown for internal errors (SQLSTATE XX***). When DEBUG, the output is the same as PRETTY but stack traces are always included. The MINIMAL and STANDARD formats are pretty JSON formats where STANDARD includes an additional JSON field `message ` . This configuration property influences on error messages of Thrift Server and SQL CLI while running queries.",
    "sinceVersion": "3.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.arrow.cache.prefetch.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, Arrow cache read path prefetches and decompresses the next batch in a background thread while the current batch is being consumed. This can significantly improve read performance for compressed Arrow caches (e.g., ZSTD) by overlapping decompression with consumption. Increases memory usage by up to one additional batch worth of Arrow vectors.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.arrow.compression.codec",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "none",
    "meaning": "Compression codec used to compress Arrow IPC data when transferring data between JVM and Python processes (e.g., toPandas, toArrow). This can significantly reduce memory usage and network bandwidth when transferring large datasets. Supported codecs: 'none' (no compression), 'zstd' (Zstandard), 'lz4' (LZ4). Note that compression may add CPU overhead but can provide substantial memory savings especially for datasets with high compression ratios.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.arrow.compression.zstd.level",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "3",
    "meaning": "Compression level for Zstandard (zstd) codec when compressing Arrow IPC data. This config is only used when spark.sql.execution.arrow.compression.codec is set to 'zstd'. Negative values provide ultra-fast compression with lower compression ratios. Positive values provide normal to maximum compression, with higher values giving better compression but slower speed. The default value 3 provides a good balance between compression speed and compression ratio.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.arrow.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "(Deprecated since Spark 3.0, please set 'spark.sql.execution.arrow.pyspark.enabled'.)",
    "sinceVersion": "2.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.arrow.fallback.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "(Deprecated since Spark 3.0, please set 'spark.sql.execution.arrow.pyspark.fallback.enabled'.)",
    "sinceVersion": "2.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.arrow.localRelationThreshold",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "48MB",
    "meaning": "When converting Arrow batches to Spark DataFrame, local collections are used in the driver side if the byte size of Arrow batches is smaller than this threshold. Otherwise, the Arrow batches are sent and deserialized to Spark internal rows in the executors.",
    "sinceVersion": "3.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.arrow.maxRecordsPerBatch",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "10000",
    "meaning": "When using Apache Arrow, limit the maximum number of records that can be written to a single ArrowRecordBatch in memory. If set to zero or negative there is no limit. See also spark.sql.execution.arrow.maxBytesPerBatch. If both are set, each batch is created when any condition of both is met.",
    "sinceVersion": "2.3.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-arrow-ipc"
  },
  {
    "key": "spark.sql.execution.arrow.pyspark.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(value of spark.sql.execution.arrow.enabled )",
    "meaning": "When true, make use of Apache Arrow for columnar data transfers in PySpark. This optimization applies to: 1. pyspark.sql.DataFrame.toPandas. 2. pyspark.sql.SparkSession.createDataFrame when its input is a Pandas DataFrame or a NumPy ndarray. The following data type is unsupported: ArrayType of TimestampType.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-arrow-ipc"
  },
  {
    "key": "spark.sql.execution.arrow.pyspark.fallback.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(value of spark.sql.execution.arrow.fallback.enabled )",
    "meaning": "When true, optimizations enabled by 'spark.sql.execution.arrow.pyspark.enabled' will fallback automatically to non-optimized implementations if an error occurs.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.arrow.pyspark.selfDestruct.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "(Experimental) When true, make use of Apache Arrow's self-destruct and split-blocks options for columnar data transfers in PySpark, when converting from Arrow to Pandas. This reduces memory usage at the cost of some CPU time. This optimization applies to: pyspark.sql.DataFrame.toPandas when 'spark.sql.execution.arrow.pyspark.enabled' is set.",
    "sinceVersion": "3.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.arrow.pyspark.validateSchema.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, validate the schema of Arrow batches returned by mapInArrow, mapInPandas and DataSource against the expected schema to ensure that they are compatible.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.arrow.pythonUDF.columnarInput.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, Arrow-based Python UDFs (pandas UDFs) can accept columnar input directly from upstream operators that produce Arrow-backed ColumnarBatch (e.g., DataSource V2 connectors), bypassing the ColumnarToRow and ArrowWriter conversion. This optimization reduces data transfer overhead between the JVM and Python worker processes.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.arrow.sparkr.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, make use of Apache Arrow for columnar data transfers in SparkR. This optimization applies to: 1. createDataFrame when its input is an R DataFrame 2. collect 3. dapply 4. gapply The following data types are unsupported: FloatType, BinaryType, ArrayType, StructType and MapType.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.arrow.transformWithStateInPySpark.maxStateRecordsPerBatch",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "10000",
    "meaning": "When using TransformWithState in PySpark (both Python Row and Pandas), limit the maximum number of state records that can be written to a single ArrowRecordBatch in memory.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.arrow.useLargeVarTypes",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When using Apache Arrow, use large variable width vectors for string and binary types. Regular string and binary types have a 2GiB limit for a column in a single record batch. Large variable types remove this limitation at the cost of higher memory usage per value.",
    "sinceVersion": "3.5.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.bypassPartialAggregation",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, skips the pre-shuffle partial aggregation and runs a single Complete-mode aggregation after the shuffle. Bypassing partial aggregation can improve performance when group cardinality is high and the pre-shuffle reduction ratio is low. When false (default), uses a two-phase Partial+Final aggregation across a shuffle. This setting has no effect on queries containing DISTINCT aggregate functions, where the partial aggregation phases are required for correctness and are always applied.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.interruptOnCancel",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, all running tasks will be interrupted if one cancels a query.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pandas.inferPandasDictAsMap",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, spark.createDataFrame will infer dict from Pandas DataFrame as a MapType. When false, spark.createDataFrame infers dict from Pandas DataFrame as a StructType which is default inferring from PyArrow.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pandas.structHandlingMode",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "legacy",
    "meaning": "The conversion mode of struct type when creating pandas DataFrame. When \"legacy\", 1. when Arrow optimization is disabled, convert to Row object, 2. when Arrow optimization is enabled, convert to dict or raise an Exception if there are duplicated nested field names. When \"row\", convert to Row object regardless of Arrow optimization. When \"dict\", convert to dict and use suffixed key names, e.g., a_0, a_1, if there are duplicated nested field names, regardless of Arrow optimization.",
    "sinceVersion": "3.5.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pandas.udf.buffer.size",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(value of spark.buffer.size )",
    "meaning": "Same as `spark.buffer.size `but only applies to Pandas UDF executions. If it is not set, the fallback is `spark.buffer.size ` . Note that Pandas execution requires more than 4 bytes. Lowering this value could make small Pandas UDF batch iterated and pipelined; however, it might degrade performance. See SPARK-27870.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pyspark.binaryAsBytes",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, BinaryType is consistently mapped to bytes in PySpark. When false, restores the PySpark behavior before 4.1.0. Before 4.1.0, BinaryType is mapped to bytearray for regular UDF and UDTF without Arrow optimization, DataFrame APIs (both Spark Classic and Spark Connect), and data sources; BinaryType is mapped to bytes for Arrow-optimized UDF and UDTF with legacy pandas conversion.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pyspark.udf.daemonKillWorkerOnFlushFailure",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(value of spark.python.daemon.killWorkerOnFlushFailure )",
    "meaning": "Same as spark.python.daemon.killWorkerOnFlushFailure for Python execution with DataFrame and SQL. It can change during runtime.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pyspark.udf.faulthandler.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(value of spark.python.worker.faulthandler.enabled )",
    "meaning": "Same as spark.python.worker.faulthandler.enabled for Python execution with DataFrame and SQL. It can change during runtime.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pyspark.udf.hideTraceback.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, only show the message of the exception from Python UDFs, hiding the stack trace. If this is enabled, simplifiedTraceback has no effect.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pyspark.udf.idleTimeoutSeconds",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(value of spark.python.worker.idleTimeoutSeconds )",
    "meaning": "Same as spark.python.worker.idleTimeoutSeconds for Python execution with DataFrame and SQL. It can change during runtime.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pyspark.udf.killOnIdleTimeout",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(value of spark.python.worker.killOnIdleTimeout )",
    "meaning": "Same as spark.python.worker.killOnIdleTimeout for Python execution with DataFrame and SQL. It can change during runtime.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pyspark.udf.simplifiedTraceback.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, the traceback from Python UDFs is simplified. It hides the Python worker, (de)serialization, etc from PySpark in tracebacks, and only shows the exception messages from UDFs. Note that this works only with CPython 3.7+.",
    "sinceVersion": "3.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pyspark.udf.tracebackDumpIntervalSeconds",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(value of spark.python.worker.tracebackDumpIntervalSeconds )",
    "meaning": "Same as spark.python.worker.tracebackDumpIntervalSeconds for Python execution with DataFrame and SQL. It can change during runtime.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pyspark.udf.tracebackWithLocals.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, include the local variables in the traceback from Python UDFs. Note that this config will print the value of every local variable in the call stack, including sensitive data like passwords or API keys. Please use this config with caution.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.python.udf.buffer.size",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(value of spark.buffer.size )",
    "meaning": "Same as `spark.buffer.size `but only applies to Python UDF executions. If it is not set, the fallback is `spark.buffer.size ` .",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.python.udf.maxRecordsPerBatch",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "100",
    "meaning": "When using Python UDFs, limit the maximum number of records that can be batched for serialization/deserialization.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pythonUDF.arrow.concurrency.level",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "The level of concurrency to execute Arrow-optimized Python UDF. This can be useful if Python UDFs use I/O intensively.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pythonUDF.arrow.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Enable Arrow optimization in regular Python UDFs. This optimization can only be enabled when the given function takes at least one argument.",
    "sinceVersion": "3.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pythonUDF.pandas.intToDecimalCoercionEnabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, convert int to Decimal python objects before converting Pandas.Series to Arrow array during serialization.Disabled by default, impacts performance.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pythonUDF.pandas.preferIntExtensionDtype",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, convert integers to Pandas ExtensionDtype (e.g. pandas.Int64Dtype) for Pandas UDF execution. Otherwise, depends on the behavior of pyarrow.Array.to_pandas on each input arrow batch.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.pythonUDTF.arrow.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Enable Arrow optimization for Python UDTFs.",
    "sinceVersion": "3.5.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.topKSortFallbackThreshold",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "2147483632",
    "meaning": "In SQL queries with a SORT followed by a LIMIT like 'SELECT x FROM t ORDER BY y LIMIT m', if m is under this threshold, do a top-K sort in memory, otherwise do a global sort which spills to disk if necessary.",
    "sinceVersion": "2.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.execution.udf.unified.execution.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, UDFs that support the language-agnostic UDF worker protocol are executed via the unified, external UDF worker framework instead of the language-specific runners. Experimental.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.experimental.optimizer.pyTranspilers",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "catalyst",
    "meaning": "Comma-separated list of Python transpilers to attempt, in order. The first transpiler that successfully produces a Catalyst expression is used. Default: catalyst.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.experimental.optimizer.transpilePyUDFs",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, attempt to transpile Python UDFs to Catalyst expressions. Transpilation also requires ANSI mode (spark.sql.ansi.enabled=true) -- the rewritten expressions target ANSI semantics, so with ANSI off the transpiler falls back to interpreted Python and a warning is logged at UDF construction. Transpiled UDFS attempt to match the Python functionality but may not be 100% equivalent. Some known differences include: overflows from input types (you can precast to decimal to avoid), type coercion on comparison, and implicit returns. This initial version only works with non-Connect Spark; Spark Connect support is to follow. This is an experimental feature.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.extendedExplainProviders",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "A comma-separated list of classes that implement the org.apache.spark.sql.ExtendedExplainGenerator trait. If provided, Spark will print extended plan information from the providers in explain plan and in the UI",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.fileSource.insert.enforceNotNull",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, Spark enforces NOT NULL constraints when inserting data into file-based data source tables (e.g., Parquet, ORC, JSON), consistent with the behavior for other data sources and V2 catalog tables. When false (default), null values are silently accepted into NOT NULL columns.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.files.archive.reader.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, supported file-based data sources can read archive files, reading each archive's entries as if they were separate files, during both scan and schema inference.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.files.ignoreCorruptFiles",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Whether to ignore corrupt files. If true, the Spark jobs will continue to run when encountering corrupted files and the contents that have been read will still be returned. This configuration is effective only when using file-based sources such as Parquet, JSON and ORC.",
    "sinceVersion": "2.1.1",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.files.ignoreInvalidPartitionPaths",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Whether to ignore invalid partition paths that do not match <column>=<value>. When the option is enabled, table with two partition directories 'table/invalid' and 'table/col=1' will only load the latter directory and ignore the invalid partition",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.files.ignoreMissingFiles",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Whether to ignore missing files. If true, the Spark jobs will continue to run when encountering missing files and the contents that have been read will still be returned. This configuration is effective only when using file-based sources such as Parquet, JSON and ORC.",
    "sinceVersion": "2.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.files.ignoredPathSegmentRegex",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "^[._]",
    "meaning": "Java regular expression matched (with find semantics) against each directory and file name during file listing; matching names are skipped from listing, partition discovery, and reads. The default '^[. ]' skips names starting with ' ' or '.' (hidden files). Regardless of the regex, names starting with '_metadata' or ' common_metadata' are always listed, names ending in '. COPYING ' are always skipped, and ' '-prefixed names containing '=' (partition directories) are always kept. This configuration is effective only when using file-based sources such as Parquet, JSON and ORC. It can be overridden per read by the 'ignoredPathSegmentRegex' data source option. An empty string disables generic hidden-file filtering (an empty regex matches nothing); note that directories it surfaces also participate in partition discovery, so a hidden directory next to partition directories causes a conflicting directory structures error unless 'spark.sql.files.ignoreInvalidPartitionPaths' is enabled.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.files.maxPartitionBytes",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "128MB",
    "meaning": "The maximum number of bytes to pack into a single partition when reading files. This configuration is effective only when using file-based sources such as Parquet, JSON and ORC.",
    "sinceVersion": "2.0.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-max-partition-bytes"
  },
  {
    "key": "spark.sql.files.maxPartitionNum",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "The suggested (not guaranteed) maximum number of split file partitions. If it is set, Spark will rescale each partition to make the number of partitions is close to this value if the initial number of partitions exceeds this value. This configuration is effective only when using file-based sources such as Parquet, JSON and ORC.",
    "sinceVersion": "3.5.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.files.maxRecordsPerFile",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "0",
    "meaning": "Maximum number of records to write out to a single file. If this value is zero or negative, there is no limit.",
    "sinceVersion": "2.2.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-delta-optimize-write"
  },
  {
    "key": "spark.sql.files.minPartitionNum",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "The suggested (not guaranteed) minimum number of split file partitions. If not set, the default value is `spark.sql.leafNodeDefaultParallelism ` . This configuration is effective only when using file-based sources such as Parquet, JSON and ORC.",
    "sinceVersion": "3.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.function.concatBinaryAsString",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When this option is set to false and all inputs are binary, `functions.concat ` returns an output as binary. Otherwise, it returns as a string.",
    "sinceVersion": "2.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.function.eltOutputAsString",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When this option is set to false and all inputs are binary, `elt ` returns an output as binary. Otherwise, it returns as a string.",
    "sinceVersion": "2.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.function.protobufExtensions.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, the from_protobuf and to_protobuf operators will support proto2 extensions when a binary file descriptor set is provided. This property will have no effect for the overloads taking a Java class name instead of a file descriptor set.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.generatedColumn.allowNullableIngest.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, writing to a table with generated columns allows omitting nullable non-generated columns from the input. Missing nullable columns are filled with null. When false, all non-generated columns must be provided.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.groupByAliases",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, aliases in a select list can be used in group by clauses. When false, an analysis exception is thrown in the case.",
    "sinceVersion": "2.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.groupByOrdinal",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, the ordinal numbers in group by clauses are treated as the position in the select list. When false, the ordinal numbers are ignored.",
    "sinceVersion": "2.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.convertInsertingPartitionedTable",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When set to true, and `spark.sql.hive.convertMetastoreParquet `or `spark.sql.hive.convertMetastoreOrc ` is true, the built-in ORC/Parquet writer is usedto process inserting into partitioned ORC/Parquet tables created by using the HiveSQL syntax.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.convertInsertingUnpartitionedTable",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When set to true, and `spark.sql.hive.convertMetastoreParquet `or `spark.sql.hive.convertMetastoreOrc ` is true, the built-in ORC/Parquet writer is usedto process inserting into unpartitioned ORC/Parquet tables created by using the HiveSQL syntax.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.convertMetastoreAsNullable",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When set to true, apply nullable to the schema when Spark use datasource APIs instead of Hive serde to read/write Hive tables in Parquet or ORC formats. This flag is effective only if `convertMetastoreParquet `or `convertMetastoreOrc ` is enabled respectively. It's recommended to set to true, when the nullability of table schema is inconsistent between the metastore and the data files.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.convertMetastoreCtas",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When set to true, Spark will try to use built-in data source writer instead of Hive serde in CTAS. This flag is effective only if `spark.sql.hive.convertMetastoreParquet `or `spark.sql.hive.convertMetastoreOrc ` is enabled respectively for Parquet and ORC formats",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.convertMetastoreInsertDir",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When set to true, Spark will try to use built-in data source writer instead of Hive serde in INSERT OVERWRITE DIRECTORY. This flag is effective only if `spark.sql.hive.convertMetastoreParquet `or `spark.sql.hive.convertMetastoreOrc ` is enabled respectively for Parquet and ORC formats",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.convertMetastoreOrc",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When set to true, the built-in ORC reader and writer are used to process ORC tables created by using the HiveQL syntax, instead of Hive serde.",
    "sinceVersion": "2.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.convertMetastoreParquet",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When set to true, the built-in Parquet reader and writer are used to process parquet tables created by using the HiveQL syntax, instead of Hive serde.",
    "sinceVersion": "1.1.1",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.convertMetastoreParquet.mergeSchema",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, also tries to merge possibly different but compatible Parquet schemas in different Parquet data files. This configuration is only effective when \"spark.sql.hive.convertMetastoreParquet\" is true.",
    "sinceVersion": "1.3.1",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.dropPartitionByName.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, Spark will get partition name rather than partition object to drop partition, which can improve the performance of drop partition.",
    "sinceVersion": "3.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.filesourcePartitionFileCacheSize",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "262144000",
    "meaning": "When nonzero, enable caching of partition file metadata in memory. All tables share a cache that can use up to specified num bytes for file metadata. This conf only has an effect when hive filesource partition management is enabled.",
    "sinceVersion": "2.1.1",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.initializeMetastoreFormatClasses",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, an InputFormat/OutputFormat class name stored in the Hive metastore is resolved with its static initializer run at resolution time. When false, the class is still loaded, so a missing class still fails here, but its static initializer is not run. Only the class name is needed when converting metastore metadata, so setting this to false avoids running a format class's static initializer during a metadata operation. Note that the conversion also runs when planning a scan or write and when inferring the schema of a Hive serde table, so with false a format class whose static initializer fails no longer fails fast at resolution time. It fails when the format is instantiated instead, which for a Hive serde scan is on the driver when the input splits are computed, and for a Hive serde write is on an executor. A table read through the built-in Parquet/ORC reader never instantiates the format, so there the initializer never runs. Keep this true (the default) to preserve the fail-fast behavior.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.manageFilesourcePartitions",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, enable metastore partition management for file source tables as well. This includes both datasource and converted Hive tables. When partition management is enabled, datasource tables store partition in the Hive metastore, and use the metastore to prune partitions during query planning when spark.sql.hive.metastorePartitionPruning is set to true.",
    "sinceVersion": "2.1.1",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.metastorePartitionPruning",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, some predicates will be pushed down into the Hive metastore so that unmatching partitions can be eliminated earlier.",
    "sinceVersion": "1.5.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.metastorePartitionPruningFallbackOnException",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Whether to fallback to get all partitions from Hive metastore and perform partition pruning on Spark client side, when encountering MetaException from the metastore. Note that Spark query performance may degrade if this is enabled and there are many partitions to be listed. If this is disabled, Spark will fail the query instead.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.metastorePartitionPruningFastFallback",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When this config is enabled, if the predicates are not supported by Hive or Spark does fallback due to encountering MetaException from the metastore, Spark will instead prune partitions by getting the partition names first and then evaluating the filter expressions on the client side. Note that the predicates with TimeZoneAwareExpression is not supported.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.showCreateTableAsSerde",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Whether to render the SHOW CREATE TABLE (without `AS SERDE ` ) statement of Hive table in the Hive DDL format. This is only for display purpose and does not affect how Spark reads or writes Hive tables.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.hive.thriftServer.async",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When set to true, Hive Thrift server executes SQL queries in an asynchronous way.",
    "sinceVersion": "1.5.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.icu.caseMappings.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When enabled we use the ICU library (instead of the JVM) to implement case mappings for strings under UTF8_BINARY collation.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.inMemoryColumnarStorage.batchSize",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "10000",
    "meaning": "Controls the size of batches for columnar caching. Larger batch sizes can improve memory utilization and compression, but risk OOMs when caching data.",
    "sinceVersion": "1.1.1",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.inMemoryColumnarStorage.compressed",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When set to true Spark SQL will automatically select a compression codec for each column based on statistics of the data.",
    "sinceVersion": "1.0.1",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.inMemoryColumnarStorage.enableVectorizedReader",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Enables vectorized reader for columnar caching.",
    "sinceVersion": "2.3.1",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.inMemoryColumnarStorage.hugeVectorReserveRatio",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "1.2",
    "meaning": "When spark.sql.inMemoryColumnarStorage.hugeVectorThreshold <= 0 or the required memory is smaller than spark.sql.inMemoryColumnarStorage.hugeVectorThreshold, spark reserves required memory * 2 memory; otherwise, spark reserves required memory * this ratio memory, and will release this column vector memory before reading the next batch rows.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.inMemoryColumnarStorage.hugeVectorThreshold",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "-1b",
    "meaning": "When the required memory is larger than this, spark reserves required memory * spark.sql.inMemoryColumnarStorage.hugeVectorReserveRatio memory next time and release this column vector memory before reading the next batch rows. -1 means disabling the optimization.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.insertIntoReplaceOn.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Enable the SQL syntax INSERT INTO ... REPLACE ON (...). The command atomically inserts new rows into a table after deleting all existing rows that match the new rows according to the specified matching condition. The inserted rows are specified by a VALUES expression or the result of a query.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.insertIntoReplaceUsing.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Enable the SQL syntax INSERT INTO ... REPLACE USING (...). The command atomically inserts new rows into a table after deleting all existing rows that match the new rows according to the key columns specified in the statement. The inserted rows are specified by a VALUES expression or the result of a query.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.json.filterPushdown.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, enable filter pushdown to JSON datasource.",
    "sinceVersion": "3.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.json.useUnsafeRow",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When set to true, use UnsafeRow to represent struct result in the JSON parser. It can be overwritten by the JSON option `useUnsafeRow ` .",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.jsonGenerator.ignoreNullFields",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Whether to ignore null fields when generating JSON objects in JSON data source and JSON functions such as to_json. If false, it generates null for null fields in JSON objects.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.leafNodeDefaultParallelism",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "The default parallelism of Spark SQL leaf nodes that produce data, such as the file scan node, the local data scan node, the range node, etc. The default value of this config is 'SparkContext#defaultParallelism'.",
    "sinceVersion": "3.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.legacy.hive.thriftServer.useZeroBasedColumnOrdinalPosition",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When set to true, Hive Thrift server returns 0-based ORDINAL_POSITION in the result of GetColumns operation, instead of the corrected 1-based.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.mapKeyDedupPolicy",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "EXCEPTION",
    "meaning": "The policy to deduplicate map keys in builtin function: CreateMap, MapFromArrays, MapFromEntries, StringToMap, MapConcat and TransformKeys. When EXCEPTION, the query fails if duplicated map keys are detected. When LAST_WIN, the map key that is inserted at last takes precedence.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.maven.additionalRemoteRepositories",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "https://maven-central.storage-download.googleapis.com/maven2/",
    "meaning": "A comma-delimited string config of the optional additional remote Maven mirror repositories. This is only used for downloading Hive jars in IsolatedClientLoader if the default Maven Central repo is unreachable.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.maxBroadcastTableSize",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "8589934592b",
    "meaning": "The maximum table size in bytes that can be broadcast in broadcast joins.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.maxMetadataStringLength",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "100",
    "meaning": "Maximum number of characters to output for a metadata string. e.g. file location in `DataSourceScanExec ` , every value will be abbreviated if exceed length.",
    "sinceVersion": "3.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.maxPlanStringLength",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "2147483632",
    "meaning": "Maximum number of characters to output for a plan string. If the plan is longer, further output will be truncated. The default setting always generates a full plan. Set this to a lower value such as 8k if plan strings are taking up too much memory or are causing OutOfMemory errors in the driver or UI processes.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.maxSinglePartitionBytes",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "128m",
    "meaning": "The maximum number of bytes allowed for a single partition. Otherwise, The planner will introduce shuffle to improve parallelism.",
    "sinceVersion": "3.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.operatorPipeSyntaxEnabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "If true, enable operator pipe syntax for Apache Spark SQL. This uses the operator pipe marker |> to indicate separation between clauses of SQL in a manner that describes the sequence of steps that the query performs in a composable fashion.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.avoidCollapseUDFWithExpensiveExpr",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Whether to avoid collapsing projections that would duplicate expensive expressions in UDFs.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.avoidDoubleFilterEval",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true avoid pushing expensive (UDF, etc.) filters down if it could result indouble evaluation. This was the behaviour prior to 3.X.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.collapseProjectAlwaysInline",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Whether to always collapse two adjacent projections and inline expressions even if it causes extra duplication.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.dynamicPartitionPruning.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, we will generate predicate for partition column when it's used as join key",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-parquet-pushdown-dpp"
  },
  {
    "key": "spark.sql.optimizer.enableCsvExpressionOptimization",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Whether to optimize CSV expressions in SQL optimizer. It includes pruning unnecessary columns from from_csv.",
    "sinceVersion": "3.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.enableJsonExpressionOptimization",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Whether to optimize JSON expressions in SQL optimizer. It includes pruning unnecessary columns from from_json, simplifying from_json + to_json, to_json + named_struct(from_json.col1, from_json.col2, ....).",
    "sinceVersion": "3.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.excludedRules",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "Configures a list of rules to be disabled in the optimizer, in which the rules are specified by their rule names and separated by comma. It is not guaranteed that all the rules in this configuration will eventually be excluded, as some rules are necessary for correctness. The optimizer will log the rules that have indeed been excluded.",
    "sinceVersion": "2.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.mergeSubplans.filterPropagation.dsv2SymmetricFilterPropagation.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, two DataSource V2 scan subplans that pushed the same strict filters but carry different best-effort (post-scan) filters can merge into one scan even when spark.sql.optimizer.mergeSubplans.filterPropagation.symmetricFilterPropagation.enabled is false. The strict filters are equal (re-enforced on the rebuilt scan) and the differing filters are pushed only as best-effort row-group/partition pruning (OR-widened), with the enclosing Filter re-checking exactness above the scan. Unlike the general symmetric case, OR-widening cannot change the strict (enforced) row set. Has no effect when spark.sql.optimizer.mergeSubplans.filterPropagation.enabled is false.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.mergeSubplans.filterPropagation.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When set to true, subquery plans that differ only in their filter conditions can be merged by propagating filters up to enclosing non-grouping aggregates.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.mergeSubplans.filterPropagation.symmetricFilterPropagation.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When set to true, two non-grouping aggregate subplans that both have filter conditions (but with different predicates) can be merged into a single scan using FILTER (WHERE ...) clauses on each aggregate expression. Merging two filtered scans broadens the combined filter to OR(f1, f2), which may reduce IO pruning (e.g. partition or file skipping) compared to the individual filters. Disabled by default; enable once the behaviour has been validated in your workload, particularly on heavily partitioned or file-pruned tables. Has no effect when spark.sql.optimizer.mergeSubplans.filterPropagation.enabled is false.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.mergeSubplans.filterPropagation.throughJoin.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When set to true, filter attributes can propagate through Join nodes during subplan merging, allowing subplans that differ only in their filter conditions and share a common join to be merged into a single scan. A filter attribute is only propagated through a join when it originates from the non-nullable (preserved) side: the left side of LeftOuter/LeftSemi/LeftAnti, the right side of RightOuter, or either side of Inner/Cross. FullOuter joins are never eligible. Has no effect when spark.sql.optimizer.mergeSubplans.filterPropagation.enabled is false.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.pushDownJoinThroughUnion.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, pushes down Join through Union when every Union branch would broadcast the right side of the join. This can improve performance by allowing each Union branch to directly perform a broadcast join, avoiding materializing the entire Union result.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.runtime.bloomFilter.applicationSideScanSizeThreshold",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "10GB",
    "meaning": "Byte size threshold of the Bloom filter application side plan's aggregated scan size. Aggregated scan byte size of the Bloom filter application side needs to be over this value to inject a bloom filter.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.runtime.bloomFilter.creationSideThreshold",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "10MB",
    "meaning": "Size threshold of the bloom filter creation side plan. Estimated size needs to be under this value to try to inject a bloom filter, unless the creation side is fully materialized and has accurate statistics.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.runtime.bloomFilter.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true and if one side of a shuffle join has a selective predicate, or is a fully materialized, repeatable cache with evidence that pruning is beneficial, we attempt to insert a bloom filter in the other side to reduce shuffle data.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.runtime.bloomFilter.expectedNumItems",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "1000000",
    "meaning": "The default number of expected items for the runtime bloomfilter",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.runtime.bloomFilter.materializedCreationSideThreshold",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "100MB",
    "meaning": "Size threshold of a fully materialized, repeatable bloom filter creation side with accurate statistics. This replaces the general creation-side threshold because scanning materialized output does not recompute its original plan.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.runtime.bloomFilter.maxNumBits",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "67108864",
    "meaning": "The max number of bits to use for the runtime bloom filter",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.runtime.bloomFilter.maxNumItems",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "4000000",
    "meaning": "The max allowed number of expected items for the runtime bloom filter",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.runtime.bloomFilter.numBits",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "8388608",
    "meaning": "The default number of bits to use for the runtime bloom filter",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.runtime.rowLevelOperationGroupFilter.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Enables runtime filtering for group-based and delta-based row-level operations. Data sources may prune entire file groups at runtime when planning a row-level operation scan. Planning-time filter pushdown is limited as not all expressions can be converted into data source filters and some expressions can only be evaluated by Spark (e.g. subqueries). Since rewriting groups or scanning unnecessary files is expensive, Spark can execute a lightweight query at runtime to find what records match the condition of the row-level operation. The information about matching records will be passed back to the row-level operation scan, allowing data sources to skip files that don't have to be processed.",
    "sinceVersion": "3.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.runtimeFilter.number.threshold",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "10",
    "meaning": "The total number of injected runtime filters (non-DPP) for a single query. This is to prevent driver OOMs with too many Bloom filters.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.optimizer.singleTaskExecution.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, eligible query fragments that read a small single-partition scan can run in a single task, skipping the shuffle that would otherwise be inserted before an operator such as a sort or aggregation. This avoids the scheduling overhead of an unnecessary shuffle for small, low-latency queries.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.orc.aggregatePushdown",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "If true, aggregates will be pushed down to ORC for optimization. Support MIN, MAX and COUNT as aggregate expression. For MIN/MAX, support boolean, integer, float and date type. For COUNT, support all data types. If statistics is missing from any ORC file footer, exception would be thrown.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.orc.columnarReaderBatchSize",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "4096",
    "meaning": "The number of rows to include in a orc vectorized reader batch. The number should be carefully chosen to minimize overhead and avoid OOMs in reading data.",
    "sinceVersion": "2.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.orc.columnarWriterBatchSize",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "1024",
    "meaning": "The number of rows to include in a orc vectorized writer batch. The number should be carefully chosen to minimize overhead and avoid OOMs in writing data.",
    "sinceVersion": "3.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.orc.compression.codec",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "zstd",
    "meaning": "Sets the compression codec used when writing ORC files. If either `compression `or `orc.compress `is specified in the table-specific options/properties, the precedence would be `compression `,`orc.compress `,`spark.sql.orc.compression.codec ` . Acceptable values include: none, uncompressed, snappy, zlib, lzo, zstd, lz4, brotli.",
    "sinceVersion": "2.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.orc.enableNestedColumnVectorizedReader",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Enables vectorized orc decoding for nested column.",
    "sinceVersion": "3.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.orc.enableVectorizedReader",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Enables vectorized orc decoding.",
    "sinceVersion": "2.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.orc.filterPushdown",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, enable filter pushdown for ORC files.",
    "sinceVersion": "1.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.orc.mergeSchema",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, the Orc data source merges schemas collected from all data files, otherwise the schema is picked from a random data file.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.orderByOrdinal",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, the ordinal numbers are treated as the position in the select list. When false, the ordinal numbers in order/sort by clause are ignored.",
    "sinceVersion": "2.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.aggregatePushdown",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "If true, aggregates will be pushed down to Parquet for optimization. Support MIN, MAX and COUNT as aggregate expression. For MIN/MAX, support boolean, integer, float and date type. For COUNT, support all data types. If statistics is missing from any Parquet file footer, exception would be thrown.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.binaryAsString",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Some other Parquet-producing systems, in particular Impala and older versions of Spark SQL, do not differentiate between binary data and strings when writing out the Parquet schema. This flag tells Spark SQL to interpret binary data as a string to provide compatibility with these systems.",
    "sinceVersion": "1.1.1",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.columnarReaderBatchSize",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "4096",
    "meaning": "The number of rows to include in a parquet vectorized reader batch. The number should be carefully chosen to minimize overhead and avoid OOMs in reading data.",
    "sinceVersion": "2.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.compression.codec",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "snappy",
    "meaning": "Sets the compression codec used when writing Parquet files. If either `compression `or `parquet.compression `is specified in the table-specific options/properties, the precedence would be `compression `,`parquet.compression `,`spark.sql.parquet.compression.codec ` . Acceptable values include: none, uncompressed, snappy, gzip, lzo, brotli, lz4, lz4_raw, zstd.",
    "sinceVersion": "1.1.1",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.enableNestedColumnVectorizedReader",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Enables vectorized Parquet decoding for nested columns (e.g., struct, list, map). Requires spark.sql.parquet.enableVectorizedReader to be enabled.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.enableVectorizedReader",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Enables vectorized parquet decoding.",
    "sinceVersion": "2.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.fieldId.read.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Field ID is a native field of the Parquet schema spec. When enabled, Parquet readers will use field IDs (if present) in the requested Spark schema to look up Parquet fields instead of using column names",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.fieldId.read.ignoreMissing",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When the Parquet file doesn't have any field IDs but the Spark read schema is using field IDs to read, we will silently return nulls when this flag is enabled, or error otherwise.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.fieldId.write.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Field ID is a native field of the Parquet schema spec. When enabled, Parquet writers will populate the field Id metadata (if present) in the Spark schema to the Parquet schema.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.filterPushdown",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Enables Parquet filter push-down optimization when set to true.",
    "sinceVersion": "1.2.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-parquet-pushdown-dpp"
  },
  {
    "key": "spark.sql.parquet.inferTimestampNTZ.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When enabled, Parquet timestamp columns with annotation isAdjustedToUTC = false are inferred as TIMESTAMP_NTZ type during schema inference. Otherwise, all the Parquet timestamp columns are inferred as TIMESTAMP_LTZ types. Note that Spark writes the output schema into Parquet's footer metadata on file writing and leverages it on file reading. Thus this configuration only affects the schema inference on Parquet files which are not written by Spark.",
    "sinceVersion": "3.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.int96AsTimestamp",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Some Parquet-producing systems, in particular Impala, store Timestamp into INT96. Spark would also store Timestamp as INT96 because we need to avoid precision lost of the nanoseconds field. This flag tells Spark SQL to interpret INT96 data as a timestamp to provide compatibility with these systems.",
    "sinceVersion": "1.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.int96TimestampConversion",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "This controls whether timestamp adjustments should be applied to INT96 data when converting to timestamps, for data written by Impala. This is necessary because Impala stores INT96 data with a different timezone offset than Hive & Spark.",
    "sinceVersion": "2.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.mergeSchema",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, the Parquet data source merges schemas collected from all data files, otherwise the schema is picked from the summary file or a random data file if no summary file is available.",
    "sinceVersion": "1.5.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.outputTimestampType",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "INT96",
    "meaning": "Sets which Parquet timestamp type to use when Spark writes data to Parquet files. INT96 is a non-standard but commonly used timestamp type in Parquet. TIMESTAMP_MICROS is a standard timestamp type in Parquet, which stores number of microseconds from the Unix epoch. TIMESTAMP_MILLIS is also standard, but with millisecond precision, which means Spark has to truncate the microsecond portion of its timestamp value.",
    "sinceVersion": "2.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.recordLevelFilter.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "If true, enables Parquet's native record-level filtering using the pushed down filters. This configuration only has an effect when 'spark.sql.parquet.filterPushdown' is enabled and the vectorized reader is not used. You can ensure the vectorized reader is not used by setting 'spark.sql.parquet.enableVectorizedReader' to false.",
    "sinceVersion": "2.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.respectSummaryFiles",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, we make assumption that all part-files of Parquet are consistent with summary files and we will ignore them when merging schema. Otherwise, if this is false, which is the default, we will merge all part-files. This should be considered as expert-only option, and shouldn't be enabled before knowing what it means exactly.",
    "sinceVersion": "1.5.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parquet.writeLegacyFormat",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "If true, data will be written in a way of Spark 1.4 and earlier. For example, decimal values will be written in Apache Parquet's fixed-length byte array format, which other systems such as Apache Hive and Apache Impala use. If false, the newer format in Parquet will be used. For example, decimals will be written in int-based format. If Parquet output is intended for use with systems that do not support this newer format, set to true.",
    "sinceVersion": "1.6.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parser.quotedRegexColumnNames",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, quoted Identifiers (using backticks) in SELECT statement are interpreted as regular expressions.",
    "sinceVersion": "2.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.parser.singleCharacterPipeOperator.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, the single character pipe token '|' can be used as an alternative to '|>' for SQL pipe operators. When false, only '|>' is recognized as a pipe operator, and '|' is only used for bitwise OR operations. This provides syntax compatibility with other languages like Splunk SPL and Kusto that use '|' for pipe operations.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.path.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, enables the SQL Standard PATH feature: SET PATH, path-based routine resolution, and CURRENT_PATH(). When false, SET PATH is rejected and resolution uses the default path only.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.pipelines.maxFlowRetryAttempts",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "2",
    "meaning": "Maximum number of times a flow can be retried",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.pivotMaxValues",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "10000",
    "meaning": "When doing a pivot without specifying values for the pivot column this is the maximum number of (distinct) values that will be collected without error.",
    "sinceVersion": "1.6.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.planner.pythonExecution.memory",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "Specifies the memory allocation for executing Python code in Spark driver, in MiB. When set, it caps the memory for Python execution to the specified amount. If not set, Spark will not limit Python's memory usage and it is up to the application to avoid exceeding the overhead memory space shared with other non-JVM processes. Note: Windows does not support resource limiting and actual resource is not limited on MacOS.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.preserveCharVarcharTypeInfo",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, Spark does not replace CHAR/VARCHAR types the STRING type, which is the default behavior of Spark 3.0 and earlier versions. This means the length checks for CHAR/VARCHAR types is enforced and CHAR type is also properly padded.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.pyspark.dataSource.profiler",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "Configure the Python Data Source profiler by enabling or disabling it with the option to choose between \"perf\" and \"memory\" types, or unsetting the config disables the profiler. This is disabled by default.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.pyspark.inferNestedDictAsStruct.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "PySpark's SparkSession.createDataFrame infers the nested dict as a map by default. When it set to true, it infers the nested dict as a struct.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.pyspark.jvmStacktrace.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, it shows the JVM stacktrace in the user-facing PySpark exception together with Python stacktrace. By default, it is disabled to hide JVM stacktrace and shows a Python-friendly exception only. Note that this is independent from log level settings.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.pyspark.plotting.max_rows",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "1000",
    "meaning": "The visual limit on plots. If set to 1000 for top-n-based plots (pie, bar, barh), the first 1000 data points will be used for plotting. For sampled-based plots (scatter, area, line), 1000 data points will be randomly sampled.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.pyspark.toJSON.returnDataFrame",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, DataFrame.toJSON in PySpark Classic returns a Dataframe instead of RDD.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.pyspark.udf.profiler",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "Configure the Python/Pandas UDF profiler by enabling or disabling it with the option to choose between \"perf\" and \"memory\" types, or unsetting the config disables the profiler. This is disabled by default.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.pyspark.worker.logging.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When set to true, this configuration enables comprehensive logging within Python worker processes that execute User-Defined Functions (UDFs), User-Defined Table Functions (UDTFs), and other Python-based operations in Spark SQL.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.readSideCharPadding",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, Spark applies string padding when reading CHAR type columns/fields, in addition to the write-side padding. This config is true by default to better enforce CHAR type semantic in cases such as external tables.",
    "sinceVersion": "3.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.redaction.options.regex",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(?i)url",
    "meaning": "Regex to decide which keys in a Spark SQL command's options map contain sensitive information. The values of options whose names that match this regex will be redacted in the explain output. This redaction is applied on top of the global redaction configuration defined by spark.redaction.regex.",
    "sinceVersion": "2.2.2",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.redaction.string.regex",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(value of spark.redaction.string.regex )",
    "meaning": "Regex to decide which parts of strings produced by Spark contain sensitive information. When this regex matches a string part, that string part is replaced by a dummy value. This is currently used to redact the output of SQL explain commands. When this conf is not set, the value from `spark.redaction.string.regex ` is used.",
    "sinceVersion": "2.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.repl.eagerEval.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Enables eager evaluation or not. When true, the top K rows of Dataset will be displayed if and only if the REPL supports the eager evaluation. Currently, the eager evaluation is supported in PySpark and SparkR. In PySpark, for the notebooks like Jupyter, the HTML table (generated by repr_html ) will be returned. For plain Python REPL, the returned outputs are formatted like dataframe.show(). In SparkR, the returned outputs are showed similar to R data.frame would.",
    "sinceVersion": "2.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.repl.eagerEval.maxNumRows",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "20",
    "meaning": "The max number of rows that are returned by eager evaluation. This only takes effect when spark.sql.repl.eagerEval.enabled is set to true. The valid range of this config is from 0 to (Int.MaxValue - 1), so the invalid config like negative and greater than (Int.MaxValue - 1) will be normalized to 0 and (Int.MaxValue - 1).",
    "sinceVersion": "2.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.repl.eagerEval.truncate",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "20",
    "meaning": "The max number of characters for each cell that is returned by eager evaluation. This only takes effect when spark.sql.repl.eagerEval.enabled is set to true.",
    "sinceVersion": "2.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.scripting.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "SQL Scripting feature is under development and its use should be done under this feature flag. SQL Scripting enables users to write procedural SQL including control flow and error handling.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.session.localRelationCacheThreshold",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "1048576",
    "meaning": "The threshold for the size in bytes of local relations to be cached at the driver side after serialization.",
    "sinceVersion": "3.5.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.session.localRelationChunkSizeBytes",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "16777216",
    "meaning": "The chunk size in bytes when splitting ChunkedCachedLocalRelation.data into batches. A new chunk is created when either spark.sql.session.localRelationChunkSizeBytes or spark.sql.session.localRelationChunkSizeRows is reached. Limited by the spark.sql.session.localRelationBatchOfChunksSizeBytes, a minimum of the two confs is used to determine the chunk size.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.session.localRelationChunkSizeRows",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "10000",
    "meaning": "The chunk size in number of rows when splitting ChunkedCachedLocalRelation.data into batches. A new chunk is created when either spark.sql.session.localRelationChunkSizeBytes or spark.sql.session.localRelationChunkSizeRows is reached.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.session.timeZone",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(value of local timezone)",
    "meaning": "The ID of session local timezone in the format of either region-based zone IDs or zone offsets. Region IDs must have the form 'area/city', such as 'America/Los_Angeles'. Zone offsets must be in the format '(+|-)HH', '(+|-)HH:mm' or '(+|-)HH:mm:ss', e.g '-08', '+01:00' or '-13:33:33'. Also 'UTC' and 'Z' are supported as aliases of '+00:00'. Other short names are not recommended to use because they can be ambiguous.",
    "sinceVersion": "2.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.shuffle.orderIndependentChecksum.enableFullRetryOnMismatch",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Whether to retry all tasks of a consumer stage when we detect checksum mismatches with its producer stages.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.shuffle.orderIndependentChecksum.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Whether to calculate order independent checksum for the shuffle data or not. If enabled, Spark will calculate a checksum that is independent of the input row order for each mapper and returns the checksums from executors to driver. This is different from the checksum computed when spark.shuffle.checksum.enabled is enabled which is sensitive to shuffle data ordering to detect file corruption. While this checksum will be the same even if the shuffle row order changes and it is used to detect whether different task attempts of the same partition produce different output data or not (same set of keyValue pairs). In case the output data has changed across retries, Spark will need to retry all tasks of the consumer stages to avoid correctness issues.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.shuffle.partitions",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "200",
    "meaning": "The default number of partitions to use when shuffling data for joins or aggregations.",
    "sinceVersion": "1.1.0",
    "mutability": "Runtime SQL",
    "deepDiveId": "conf-shuffle-partitions"
  },
  {
    "key": "spark.sql.shuffle.spreadNullJoinKeys.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, Spark may spread rows with NULL equi-join keys across shuffle partitions for shuffled LEFT, RIGHT, and FULL OUTER equi-joins and LEFT ANTI equi-joins on nullable keys to reduce shuffle skew. Null-aware join output partitioning does not satisfy a strict ClusteredDistribution, so downstream grouping, windowing, or equi-joins may require an extra shuffle. If one input is already hash partitioned, only the other input may be reshuffled into the null-aware layout, so the pre-shuffled input can keep its NULL skew.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.shuffleDependency.fileCleanup.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "(Deprecated since Spark 4.1, please set 'spark.sql.connect.shuffleDependency.fileCleanup.enabled'.)",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.shuffleDependency.skipMigration.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When enabled, shuffle dependencies for a Spark Connect SQL execution are marked at the end of the execution, and they will not be migrated during decommissions.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.shuffledHashJoinFactor",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "3",
    "meaning": "The shuffle hash join can be selected if the data size of small side multiplied by this factor is still smaller than the large side.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.bucketing.autoBucketedScan.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, decide whether to do bucketed scan on input tables based on query plan automatically. Do not use bucketed scan if 1. query does not have operators to utilize bucketing (e.g. join, group-by, etc), or 2. there's an exchange operator between these operators and table scan. Note when 'spark.sql.sources.bucketing.enabled' is set to false, this configuration does not take any effect.",
    "sinceVersion": "3.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.bucketing.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When false, we will treat bucketed table as normal table",
    "sinceVersion": "2.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.bucketing.maxBuckets",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "100000",
    "meaning": "The maximum number of buckets allowed.",
    "sinceVersion": "2.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.default",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "parquet",
    "meaning": "The default data source to use in input/output.",
    "sinceVersion": "1.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.parallelPartitionDiscovery.threshold",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "32",
    "meaning": "The maximum number of paths allowed for listing files at driver side. If the number of detected paths exceeds this value during partition discovery, it tries to list the files with another Spark distributed job. This configuration is effective only when using file-based sources such as Parquet, JSON and ORC.",
    "sinceVersion": "1.5.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.partitionColumnTypeInference.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, automatically infer the data types for partitioned columns.",
    "sinceVersion": "1.5.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.partitionOverwriteMode",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "STATIC",
    "meaning": "When INSERT OVERWRITE a partitioned data source table, we currently support 2 modes: static and dynamic. In static mode, Spark deletes all the partitions that match the partition specification(e.g. PARTITION(a=1,b)) in the INSERT statement, before overwriting. In dynamic mode, Spark doesn't delete partitions ahead, and only overwrite those partitions that have data written into it at runtime. By default we use static mode to keep the same behavior of Spark prior to 2.3. Note that this config doesn't affect Hive serde tables, as they are always overwritten with dynamic mode. This can also be set as an output option for a data source using key partitionOverwriteMode (which takes precedence over this setting), e.g. dataframe.write.option(\"partitionOverwriteMode\", \"dynamic\").save(path).",
    "sinceVersion": "2.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.structPredicateDecompose.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, struct equality predicates (= and <=>) are decomposed into field-level equality predicates for filter pushdown to data sources. The decomposed predicates are pushed as additional hints for data skipping (e.g. Parquet row-group filtering). The original struct predicate is always retained as a post-scan filter for correctness.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.v2.bucketing.allowCompatibleTransforms.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Whether to allow storage-partition join in the case where the partition transforms are compatible but not identical. This config requires both spark.sql.sources.v2.bucketing.enabled and spark.sql.sources.v2.bucketing.pushPartValues.enabled to be enabled and spark.sql.sources.v2.bucketing.partiallyClusteredDistribution.enabled to be disabled.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.v2.bucketing.allowKeysSubsetOfPartitionKeys.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Whether to allow storage-partitioned operations (joins, aggregates, and windows) in the case where the operation's keys are a subset of the partition keys of the source tables. At planning time, Spark will group the partitions by only those keys that are in the operation's keys. That is currently enabled only if spark.sql.requireAllClusterKeysForDistribution is false. This config also gates grouping a partitioning whose keys collapsed, that is, where a projection or a reduction mapped keys that were distinct in the source onto the same key, so that grouping them would produce a partition larger than any the source declared. That applies regardless of spark.sql.requireAllClusterKeysForDistribution. It does not apply to duplicate keys the source itself reported, which are grouped without this config.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.v2.bucketing.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Similar to spark.sql.sources.bucketing.enabled, this config is used to enable bucketing for V2 data sources. When turned on, Spark will recognize the specific distribution reported by a V2 data source through SupportsReportPartitioning, and will try to avoid shuffle if necessary.",
    "sinceVersion": "3.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.v2.bucketing.partiallyClusteredDistribution.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "During a storage-partitioned join, whether to allow input partitions to be partially clustered, when both sides of the join are of KeyedPartitioning. At planning time, Spark will pick the side with less data size based on table statistics, group and replicate them to match the other side. This is an optimization on skew join and can help to reduce data skewness when certain partitions are assigned large amount of data. This config requires both spark.sql.sources.v2.bucketing.enabled and spark.sql.sources.v2.bucketing.pushPartValues.enabled to be enabled",
    "sinceVersion": "3.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.v2.bucketing.partition.filter.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Whether to filter partitions when running storage-partition join. When enabled, partitions without matches on the other side can be omitted for scanning, if allowed by the join type. This config requires both spark.sql.sources.v2.bucketing.enabled and spark.sql.sources.v2.bucketing.pushPartValues.enabled to be enabled.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.v2.bucketing.partitionKeyOrdering.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When enabled, Spark derives output ordering from the partition key expressions of a V2 data source that reports a KeyedPartitioning but does not report explicit ordering via SupportsReportOrdering. Within a single partition all rows share the same key value, so the data is trivially sorted by those expressions. Partition transforms such as `days(ts)`or `bucket(8, id)` are left out of the ordering. Requires spark.sql.sources.v2.bucketing.enabled to be enabled.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.v2.bucketing.preserveKeyOrderingOnCoalesce.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When enabled, Spark preserves sort orders over partition key expressions when GroupPartitionsExec coalesces multiple input partitions into one output partition. Because all merged partitions share the same partition key value, sort orders over those key expressions remain valid after the merge. This applies to both the ordering reported via SupportsReportOrdering and the ordering derived from spark.sql.sources.v2.bucketing.partitionKeyOrdering.enabled. Sort orders over partition transforms such as `days(ts)`or `bucket(8, id)` are left out. Requires spark.sql.sources.v2.bucketing.enabled to be enabled.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.v2.bucketing.preserveOrderingOnCoalesce.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When turned on, GroupPartitionsExec will use sorted merge to preserve full ordering (as opposed to the key-derived ordering preserved by spark.sql.sources.v2.bucketing.preserveKeyOrderingOnCoalesce.enabled) when coalescing multiple partitions with the same key. This allows eliminating downstream sorts when data is both partitioned and sorted. When this config is enabled, the effect of spark.sql.sources.v2.bucketing.preserveKeyOrderingOnCoalesce.enabled is fully subsumed: full ordering implies key-derived ordering. However, sorted merge uses more resources (priority queue, comparison overhead) than simple concatenation, especially when coalescing many partitions. When turned off, only key-derived ordering is preserved during coalescing. This config requires spark.sql.sources.v2.bucketing.enabled to be enabled.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.v2.bucketing.pushPartValues.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Whether to pushdown common partition values when spark.sql.sources.v2.bucketing.enabled is enabled. When turned on, if both sides of a join are of KeyedPartitioning and if they share compatible partition keys, even if they don't have the exact same partition values, Spark will calculate a superset of partition values and pushdown that info to group partition nodes, which will use empty partitions for the missing partition values on either side. This could help to eliminate unnecessary shuffles",
    "sinceVersion": "3.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.v2.bucketing.shuffle.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "During a storage-partitioned join, whether to allow to shuffle only one side. When only one side is KeyedPartitioning, if the conditions are met, spark will only shuffle the other side. This optimization will reduce the amount of data that needs to be shuffle. This config requires spark.sql.sources.v2.bucketing.enabled to be enabled",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.sources.v2.bucketing.sorting.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When turned on, Spark will recognize the specific distribution reported by a V2 data source through SupportsReportPartitioning, and will try to avoid a shuffle if possible when sorting by those columns. This config requires spark.sql.sources.v2.bucketing.enabled to be enabled.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.stackTracesInDataFrameContext",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "1",
    "meaning": "The number of non-Spark stack traces in the captured DataFrame query context.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.statistics.fallBackToHdfs",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, it will fall back to HDFS if the table statistics are not available from table metadata. This is useful in determining if a table is small enough to use broadcast joins. This flag is effective only for non-partitioned Hive tables. For non-partitioned data source tables, it will be automatically recalculated if table statistics are not available. For partitioned data source and partitioned Hive tables, It is 'spark.sql.defaultSizeInBytes' if table statistics are not available.",
    "sinceVersion": "2.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.statistics.histogram.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Generates histograms when computing column statistics if enabled. Histograms can provide better estimation accuracy. Currently, Spark only supports equi-height histogram. Note that collecting histograms takes extra cost. For example, collecting column statistics usually takes only one table scan, but generating equi-height histogram will cause an extra table scan.",
    "sinceVersion": "2.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.statistics.size.autoUpdate.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Enables automatic update for table size once table's data is changed. Note that if the total number of files of the table is very large, this can be expensive and slow down data change commands.",
    "sinceVersion": "2.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.statistics.updatePartitionStatsInAnalyzeTable.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When this config is enabled, Spark will also update partition statistics in analyze table command (i.e., ANALYZE TABLE .. COMPUTE STATISTICS [NOSCAN]). Note the command will also become more expensive. When this config is disabled, Spark will only update table level statistics.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.storeAssignmentPolicy",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "ANSI",
    "meaning": "When inserting a value into a column with different data type, Spark will perform type coercion. Currently, we support 3 policies for the type coercion rules: ANSI, legacy and strict. With ANSI policy, Spark performs the type coercion as per ANSI SQL. In practice, the behavior is mostly the same as PostgreSQL. It disallows certain unreasonable type conversions such as converting `string `to `int `or `double `to `boolean `. With legacy policy, Spark allows the type coercion as long as it is a valid `Cast `, which is very loose. e.g. converting `string `to `int `or `double `to `boolean `is allowed. It is also the only behavior in Spark 2.x and it is compatible with Hive. With strict policy, Spark doesn't allow any possible precision loss or data truncation in type coercion, e.g. converting `double `to `int `or `decimal `to `double ` is not allowed.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.checkpointLocation",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "The default location for storing checkpoint data for streaming queries.",
    "sinceVersion": "2.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.continuous.epochBacklogQueueSize",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "10000",
    "meaning": "The max number of entries to be stored in queue to wait for late epochs. If this parameter is exceeded by the size of the queue, stream will stop with an error.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.disabledV2Writers",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "",
    "meaning": "A comma-separated list of fully qualified data source register class names for which StreamWriteSupport is disabled. Writes to these sources will fall back to the V1 Sinks.",
    "sinceVersion": "2.3.1",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.fileSource.cleaner.numThreads",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "1",
    "meaning": "Number of threads used in the file source completed file cleaner.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.forceDeleteTempCheckpointLocation",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, enable temporary checkpoint locations force delete.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.metricsEnabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Whether Dropwizard/Codahale metrics will be reported for active streaming queries.",
    "sinceVersion": "2.0.2",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.minBatchesToRetain",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "100",
    "meaning": "The minimum number of batches that must be retained and made recoverable. This also controls the lifecycle of checkpoint files: state, offset and commit log files older than this many batches are eligible for cleanup. Must be positive.",
    "sinceVersion": "2.1.1",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.multipleWatermarkPolicy",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "min",
    "meaning": "Policy to calculate the global watermark value when there are multiple watermark operators in a streaming query. The default value is 'min' which chooses the minimum watermark reported across multiple operators. Other alternative value is 'max' which chooses the maximum across multiple operators. Note: This configuration cannot be changed between query restarts from the same checkpoint location.",
    "sinceVersion": "2.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.noDataMicroBatches.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Whether streaming micro-batch engine will execute batches without data for eager state management for stateful streaming queries.",
    "sinceVersion": "2.4.1",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.numRecentProgressUpdates",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "100",
    "meaning": "The number of progress updates to retain for a streaming query",
    "sinceVersion": "2.1.1",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.realTimeMode.allowlistCheck",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Whether to check all operators, sinks used in real-time mode are in the allowlist.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.realTimeMode.minBatchDuration",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "5000ms",
    "meaning": "The minimum long-running batch duration in milliseconds for real-time mode.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.sessionWindow.merge.sessions.in.local.partition",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, streaming session window sorts and merge sessions in local partition prior to shuffle. This is to reduce the rows to shuffle, but only beneficial when there're lots of rows in a batch being assigned to same sessions.",
    "sinceVersion": "3.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.stateStore.commitValidation.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, Spark will validate that all StateStore instances have committed for stateful streaming queries using foreachBatch. This helps detect cases where user-defined functions in foreachBatch (e.g., show(), limit()) don't process all partitions, which can lead to incorrect results. The validation only applies to foreachBatch sinks without global aggregates or limits.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.stateStore.encodingFormat",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "unsaferow",
    "meaning": "The encoding format used for stateful operators to store information in the state store",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.stateStore.stateSchemaCheck",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, Spark will validate the state schema against schema on existing state and fail query if it's incompatible.",
    "sinceVersion": "3.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.stopActiveRunOnRestart",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Running multiple runs of the same streaming query concurrently is not supported. If we find a concurrent active run for a streaming query (in the same or different SparkSessions on the same cluster) and this flag is true, we will stop the old streaming query run to start the new one.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.stopTimeout",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "0",
    "meaning": "How long to wait in milliseconds for the streaming execution thread to stop when calling the streaming query's stop() method. 0 or negative values wait indefinitely.",
    "sinceVersion": "3.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.transformWithState.stateSchemaVersion",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "3",
    "meaning": "The version of the state schema used by the transformWithState operator",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.streaming.validateEventTimeWatermarkColumn",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, check that eventTime in withWatermark is a top-level column.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.thriftServer.catalogMetadata.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, JDBC metadata operations (getCatalogs, getSchemas, getTables, getColumns) are DataSource V2 catalog-aware: getCatalogs returns all loaded catalogs, and TABLE_CAT is populated with the real catalog name. When false, the legacy behavior is preserved (empty TABLE_CAT and getCatalogs returns no rows). Known limitation: when the current catalog is a DSv2 catalog and this conf is enabled, getSchemas lists the DSv2 catalog's namespaces while getTables/getColumns still enumerate session catalog (spark_catalog) objects until DSv2 routing for those operations lands in a follow-up.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.thriftServer.interruptOnCancel",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(value of spark.sql.execution.interruptOnCancel )",
    "meaning": "When true, all running tasks will be interrupted if one cancels a query. When false, all running tasks will remain until finished.",
    "sinceVersion": "3.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.thriftServer.queryTimeout",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "0ms",
    "meaning": "Set a query duration timeout in seconds in Thrift Server. If the timeout is set to a positive value, a running query will be cancelled automatically when the timeout is exceeded, otherwise the query continues to run till completion. If timeout values are set for each statement via `java.sql.Statement.setQueryTimeout ` and they are smaller than this configuration value, they take precedence. If you set this timeout and prefer to cancel the queries right away without waiting task to finish, consider enabling spark.sql.thriftServer.interruptOnCancel together.",
    "sinceVersion": "3.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.thriftserver.scheduler.pool",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "Set a Fair Scheduler pool for a JDBC client session.",
    "sinceVersion": "1.1.1",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.thriftserver.shuffleDependency.fileCleanup.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When enabled, shuffle files will be cleaned up at the end of Thrift server SQL executions.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.thriftserver.ui.retainedSessions",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "200",
    "meaning": "The number of SQL client sessions kept in the JDBC/ODBC web UI history.",
    "sinceVersion": "1.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.thriftserver.ui.retainedStatements",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "200",
    "meaning": "The number of SQL statements kept in the JDBC/ODBC web UI history.",
    "sinceVersion": "1.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.timeTravel.atSyntax.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, a table name in a query or in table-reading APIs can carry a time travel suffix: 'name@v123' reads version 123 of the table, and 'name@20240101000000000' (format yyyyMMddHHmmssSSS, interpreted in the session time zone) reads the table as of that timestamp, to millisecond precision (use TIMESTAMP AS OF for finer granularity). When false, '@' in table names fails at parse time.",
    "sinceVersion": "4.3.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.timeTravelTimestampKey",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "timestampAsOf",
    "meaning": "The option name to specify the time travel timestamp when reading a table.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.timeTravelVersionKey",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "versionAsOf",
    "meaning": "The option name to specify the time travel table version when reading a table.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.timestampType",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "TIMESTAMP_LTZ",
    "meaning": "Configures the default timestamp type of Spark SQL, including SQL DDL, Cast clause, type literal and the schema inference of data sources. Setting the configuration as TIMESTAMP_NTZ will use TIMESTAMP WITHOUT TIME ZONE as the default type while putting it as TIMESTAMP_LTZ will use TIMESTAMP WITH LOCAL TIME ZONE. Before the 3.4.0 release, Spark only supports the TIMESTAMP WITH LOCAL TIME ZONE type.",
    "sinceVersion": "3.4.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.transposeMaxValues",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "500",
    "meaning": "When doing a transpose without specifying values for the index column this is the maximum number of values that will be transposed without error.",
    "sinceVersion": "4.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.tvf.allowMultipleTableArguments.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "When true, allows multiple table arguments for table-valued functions, receiving the cartesian product of all the rows of these tables.",
    "sinceVersion": "3.5.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.udt.allowCreatingUDTFromString",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "When true, Spark loads and instantiates the UserDefinedType class named in a schema string (for example the schema stored in Parquet/ORC file metadata) while inferring or parsing a schema. Because the class name is taken from the data being read, a crafted file can make Spark load an arbitrary class from the classpath. Set this to false to block loading UDT classes by name, optionally allowing specific classes via 'spark.sql.udt.allowedDynamicUDTClasses'.",
    "sinceVersion": "4.1.3",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.udt.allowedDynamicUDTClasses",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "",
    "meaning": "When 'spark.sql.udt.allowCreatingUDTFromString' is false, UserDefinedType classes listed here (by fully qualified class name) may still be loaded and instantiated from a schema string. Has no effect when UDT loading is enabled.",
    "sinceVersion": "4.1.3",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.ui.explainMode",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "formatted",
    "meaning": "Configures the query explain mode used in the Spark SQL UI. The value can be 'simple', 'extended', 'codegen', 'cost', or 'formatted'. The default value is 'formatted'.",
    "sinceVersion": "3.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.variable.substitute",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "This enables substitution using syntax like `${var}`,`${system:var}`, and `${env:var}` .",
    "sinceVersion": "2.0.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.window.segmentTree.blockSize",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "65536",
    "meaning": "Block size, in rows, for the block-chunked segment tree used by moving window frames. Each leaf of the tree aggregates this many consecutive rows. Smaller values reduce per-partition memory and speed up tree build for small partitions, but make the tree deeper and increase query cost for wide frames. Larger values amortize build cost and shrink the tree but increase the per-block prefix/suffix scan cost within a block. The default is tuned for partitions on the order of tens of thousands to millions of rows.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.window.segmentTree.enabled",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "false",
    "meaning": "Use block-chunked segment tree for moving aggregate window frames whose functions are all DeclarativeAggregate without FILTER/DISTINCT.",
    "sinceVersion": "4.2.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.xml.variant.respectInferSchema",
    "section": "Spark SQL: Runtime SQL Configuration",
    "defaultVal": "true",
    "meaning": "Kill switch for the SPARK-56554 fix. When true (default), the XML to Variant parser honors the 'inferSchema' option: if 'inferSchema' is false, primitive leaf values (text and attributes) are preserved as strings inside the Variant instead of being inferred as boolean, long, or decimal. Set this conf to false to restore the pre-SPARK-56554 behavior of always inferring types regardless of the 'inferSchema' option.",
    "sinceVersion": "4.1.0",
    "mutability": "Runtime SQL"
  },
  {
    "key": "spark.sql.cache.serializer",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "org.apache.spark.sql.execution.columnar.DefaultCachedBatchSerializer",
    "meaning": "The name of a class that implements org.apache.spark.sql.columnar.CachedBatchSerializer. It will be used to translate SQL data into a format that can more efficiently be cached. The underlying API is subject to change so use with caution. Multiple classes cannot be specified. The class must have a no-arg constructor. Available implementations include: org.apache.spark.sql.execution.columnar.DefaultCachedBatchSerializer (default) and org.apache.spark.sql.execution.columnar.ArrowCachedBatchSerializer (Arrow format with zero-copy columnar reads and better Arrow ecosystem interoperability).",
    "sinceVersion": "3.1.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.catalog.spark_catalog.defaultDatabase",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "default",
    "meaning": "The default database for session catalog.",
    "sinceVersion": "3.4.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.event.truncate.length",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "2147483647",
    "meaning": "Threshold of SQL length beyond which it will be truncated before adding to event. Defaults to no truncation. If set to 0, callsite will be logged instead.",
    "sinceVersion": "3.0.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.extensions",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "A comma-separated list of classes that implement Function1[SparkSessionExtensions, Unit] used to configure Spark Session extensions. The classes must have a no-args constructor. If multiple extensions are specified, they are applied in the specified order. For the case of rules and planner strategies, they are applied in the specified order. For the case of parsers, the last parser is used and each parser can delegate to its predecessor. For the case of function name conflicts, the last registered function name is used.",
    "sinceVersion": "2.2.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.extensions.test.loadFromCp",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "true",
    "meaning": "Flag that determines if we should load extensions from the classpath using the SparkSessionExtensionsProvider mechanism. This is a test only flag.",
    "sinceVersion": "",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.hive.metastore.barrierPrefixes",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "",
    "meaning": "A comma separated list of class prefixes that should explicitly be reloaded for each version of Hive that Spark SQL is communicating with. For example, Hive UDFs that are declared in a prefix that typically would be shared (i.e. `org.apache.spark.*` ).",
    "sinceVersion": "1.4.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.hive.metastore.jars",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "builtin",
    "meaning": "Location of the jars that should be used to instantiate the HiveMetastoreClient. This property can be one of four options: 1. \"builtin\" Use Hive 2.3.10, which is bundled with the Spark assembly when `-Phive `is enabled. When this option is chosen,`spark.sql.hive.metastore.version `must be either `2.3.10 `or not defined. 2. \"maven\" Use Hive jars of specified version downloaded from Maven repositories. 3. \"path\" Use Hive jars configured by `spark.sql.hive.metastore.jars.path `in comma separated format. Support both local or remote paths.The provided jars should be the same version as `spark.sql.hive.metastore.version `. 4. A classpath in the standard format for both Hive and Hadoop. The provided jars should be the same version as `spark.sql.hive.metastore.version ` .",
    "sinceVersion": "1.4.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.hive.metastore.jars.path",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "",
    "meaning": "Comma-separated paths of the jars that used to instantiate the HiveMetastoreClient. This configuration is useful only when `spark.sql.hive.metastore.jars `is set as `path `. The paths can be any of the following format: 1. file://path/to/jar/foo.jar 2. hdfs://nameservice/path/to/jar/foo.jar 3. /path/to/jar/ (path without URI scheme follow conf `fs.defaultFS ` 's URI schema) 4. [http/https/ftp]://path/to/jar/foo.jar Note that 1, 2, and 3 support wildcard. For example: 1. file://path/to/jar/ ,file://path2/to/jar/ / .jar 2. hdfs://nameservice/path/to/jar/ ,hdfs://nameservice2/path/to/jar/ / .jar",
    "sinceVersion": "3.1.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.hive.metastore.sharedPrefixes",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "com.mysql.jdbc,com.mysql.cj,org.postgresql,com.microsoft.sqlserver,oracle.jdbc",
    "meaning": "A comma separated list of class prefixes that should be loaded using the classloader that is shared between Spark SQL and a specific version of Hive. An example of classes that should be shared is JDBC drivers that are needed to talk to the metastore. Other classes that need to be shared are those that interact with classes that are already shared. For example, custom appenders that are used by log4j.",
    "sinceVersion": "1.4.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.hive.metastore.version",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "2.3.10",
    "meaning": "Version of the Hive metastore. Available options are `2.0.0 `through `2.3.10 `,`3.0.0 `through `3.1.3 `and `4.0.0 `through `4.1.0 ` .",
    "sinceVersion": "1.4.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.hive.thriftServer.singleSession",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "false",
    "meaning": "When set to true, Hive Thrift server is running in a single session mode. All the JDBC/ODBC connections share the temporary views, function registries, SQL configuration and the current database.",
    "sinceVersion": "1.6.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.hive.version",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "2.3.10",
    "meaning": "The compiled, a.k.a, builtin Hive version of the Spark distribution bundled with. Note that, this a read-only conf and only used to report the built-in hive version. If you want a different metastore client for Spark to call, please refer to spark.sql.hive.metastore.version.",
    "sinceVersion": "1.1.1",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.metadataCacheTTLSeconds",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "-1000ms",
    "meaning": "Time-to-live (TTL) value for the metadata caches: partition file metadata cache and session catalog cache. This configuration only has an effect when this value having a positive value (> 0). It also requires setting 'spark.sql.catalogImplementation' to `hive `, setting 'spark.sql.hive.filesourcePartitionFileCacheSize' > 0 and setting 'spark.sql.hive.manageFilesourcePartitions' to `true ` to be applied to the partition file metadata cache.",
    "sinceVersion": "3.1.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.queryExecutionListeners",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "List of class names implementing QueryExecutionListener that will be automatically added to newly created sessions. The classes should have either a no-arg constructor, or a constructor that expects a SparkConf argument.",
    "sinceVersion": "2.3.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.reflect.allowList",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "",
    "meaning": "A comma-separated allow list of regular expressions matched against the canonical static method name (in the form `class.method `, e.g.`java.util.UUID.randomUUID `) that the `reflect `and `java_method `SQL functions are allowed to invoke. A method is allowed when its `class.method ` name fully matches at least one of the patterns. When the list is empty (the default), all such invocations are allowed.",
    "sinceVersion": "4.3.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.sources.disabledJdbcConnProviderList",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "",
    "meaning": "Configures a list of JDBC connection providers, which are disabled. The list contains the name of the JDBC connection providers separated by comma.",
    "sinceVersion": "3.1.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.streaming.streamingQueryListeners",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "(none)",
    "meaning": "List of class names implementing StreamingQueryListener that will be automatically added to newly created sessions. The classes should have either a no-arg constructor, or a constructor that expects a SparkConf argument.",
    "sinceVersion": "2.4.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.streaming.ui.enabled",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "true",
    "meaning": "Whether to run the Structured Streaming Web UI for the Spark application when the Spark Web UI is enabled.",
    "sinceVersion": "3.0.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.streaming.ui.retainedProgressUpdates",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "100",
    "meaning": "The number of progress updates to retain for a streaming query for Structured Streaming UI.",
    "sinceVersion": "3.0.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.streaming.ui.retainedQueries",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "100",
    "meaning": "The number of inactive queries to retain for Structured Streaming UI.",
    "sinceVersion": "3.0.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.ui.retainedExecutions",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "1000",
    "meaning": "Number of executions to retain in the Spark UI.",
    "sinceVersion": "1.5.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.sql.warehouse.dir",
    "section": "Spark SQL: Static SQL Configuration",
    "defaultVal": "(value of $PWD/spark-warehouse )",
    "meaning": "The default location for managed databases and tables.",
    "sinceVersion": "2.0.0",
    "mutability": "Static SQL"
  },
  {
    "key": "spark.streaming.backpressure.enabled",
    "section": "Spark Streaming",
    "defaultVal": "false",
    "meaning": "Enables or disables Spark Streaming's internal backpressure mechanism (since 1.5). This enables the Spark Streaming to control the receiving rate based on the current batch scheduling delays and processing times so that the system receives only as fast as the system can process. Internally, this dynamically sets the maximum receiving rate of receivers. This rate is upper bounded by the values `spark.streaming.receiver.maxRate `and `spark.streaming.kafka.maxRatePerPartition ` if they are set (see below).",
    "sinceVersion": "1.5.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.streaming.backpressure.initialRate",
    "section": "Spark Streaming",
    "defaultVal": "not set",
    "meaning": "This is the initial maximum receiving rate at which each receiver will receive data for the first batch when the backpressure mechanism is enabled.",
    "sinceVersion": "2.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.streaming.blockInterval",
    "section": "Spark Streaming",
    "defaultVal": "200ms",
    "meaning": "Interval at which data received by Spark Streaming receivers is chunked into blocks of data before storing them in Spark. Minimum recommended - 50 ms. See the performance tuning section in the Spark Streaming programming guide for more details.",
    "sinceVersion": "0.8.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.streaming.receiver.maxRate",
    "section": "Spark Streaming",
    "defaultVal": "not set",
    "meaning": "Maximum rate (number of records per second) at which each receiver will receive data. Effectively, each stream will consume at most this number of records per second. Setting this configuration to 0 or a negative number will put no limit on the rate. See the deployment guide in the Spark Streaming programming guide for mode details.",
    "sinceVersion": "1.0.2",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.streaming.receiver.writeAheadLog.enable",
    "section": "Spark Streaming",
    "defaultVal": "false",
    "meaning": "Enable write-ahead logs for receivers. All the input data received through receivers will be saved to write-ahead logs that will allow it to be recovered after driver failures. See the deployment guide in the Spark Streaming programming guide for more details.",
    "sinceVersion": "1.2.1",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.streaming.unpersist",
    "section": "Spark Streaming",
    "defaultVal": "true",
    "meaning": "Force RDDs generated and persisted by Spark Streaming to be automatically unpersisted from Spark's memory. The raw input data received by Spark Streaming is also automatically cleared. Setting this to false will allow the raw data and persisted RDDs to be accessible outside the streaming application as they will not be cleared automatically. But it comes at the cost of higher memory usage in Spark.",
    "sinceVersion": "0.9.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.streaming.stopGracefullyOnShutdown",
    "section": "Spark Streaming",
    "defaultVal": "false",
    "meaning": "If `true `, Spark shuts down the `StreamingContext ` gracefully on JVM shutdown rather than immediately.",
    "sinceVersion": "1.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.streaming.kafka.maxRatePerPartition",
    "section": "Spark Streaming",
    "defaultVal": "not set",
    "meaning": "Maximum rate (number of records per second) at which data will be read from each Kafka partition when using the new Kafka direct stream API. See the Kafka Integration guide for more details.",
    "sinceVersion": "1.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.streaming.kafka.minRatePerPartition",
    "section": "Spark Streaming",
    "defaultVal": "1",
    "meaning": "Minimum rate (number of records per second) at which data will be read from each Kafka partition when using the new Kafka direct stream API.",
    "sinceVersion": "2.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.streaming.ui.retainedBatches",
    "section": "Spark Streaming",
    "defaultVal": "1000",
    "meaning": "How many batches the Spark Streaming UI and status APIs remember before garbage collecting.",
    "sinceVersion": "1.0.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.streaming.driver.writeAheadLog.closeFileAfterWrite",
    "section": "Spark Streaming",
    "defaultVal": "false",
    "meaning": "Whether to close the file after writing a write-ahead log record on the driver. Set this to 'true' when you want to use S3 (or any file system that does not support flushing) for the metadata WAL on the driver.",
    "sinceVersion": "1.6.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.streaming.receiver.writeAheadLog.closeFileAfterWrite",
    "section": "Spark Streaming",
    "defaultVal": "false",
    "meaning": "Whether to close the file after writing a write-ahead log record on the receivers. Set this to 'true' when you want to use S3 (or any file system that does not support flushing) for the data WAL on the receivers.",
    "sinceVersion": "1.6.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.r.numRBackendThreads",
    "section": "SparkR (deprecated)",
    "defaultVal": "2",
    "meaning": "Number of threads used by RBackend to handle RPC calls from SparkR package.",
    "sinceVersion": "1.4.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.r.command",
    "section": "SparkR (deprecated)",
    "defaultVal": "Rscript",
    "meaning": "Executable for executing R scripts in cluster modes for both driver and workers.",
    "sinceVersion": "1.5.3",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.r.driver.command",
    "section": "SparkR (deprecated)",
    "defaultVal": "spark.r.command",
    "meaning": "Executable for executing R scripts in client modes for driver. Ignored in cluster modes.",
    "sinceVersion": "1.5.3",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.r.shell.command",
    "section": "SparkR (deprecated)",
    "defaultVal": "R",
    "meaning": "Executable for executing sparkR shell in client modes for driver. Ignored in cluster modes. It is the same as environment variable `SPARKR_DRIVER_R `, but take precedence over it.`spark.r.shell.command `is used for sparkR shell while `spark.r.driver.command ` is used for running R script.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.r.backendConnectionTimeout",
    "section": "SparkR (deprecated)",
    "defaultVal": "6000",
    "meaning": "Connection timeout set by R process on its connection to RBackend in seconds.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.r.heartBeatInterval",
    "section": "SparkR (deprecated)",
    "defaultVal": "100",
    "meaning": "Interval for heartbeats sent from SparkR backend to R process to prevent connection timeout.",
    "sinceVersion": "2.1.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.graphx.pregel.checkpointInterval",
    "section": "GraphX",
    "defaultVal": "-1",
    "meaning": "Checkpoint interval for graph and message in Pregel. It used to avoid stackOverflowError due to long lineage chains after lots of iterations. The checkpoint is disabled by default.",
    "sinceVersion": "2.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "JAVA_HOME",
    "section": "Environment Variables",
    "defaultVal": "(spark-env.sh)",
    "meaning": "Location where Java is installed (if it's not on your default `PATH ` ).",
    "sinceVersion": "-",
    "mutability": "Env Variable"
  },
  {
    "key": "PYSPARK_PYTHON",
    "section": "Environment Variables",
    "defaultVal": "(spark-env.sh)",
    "meaning": "Python binary executable to use for PySpark in both driver and workers (default is `python3 `if available, otherwise `python `). Property `spark.pyspark.python ` take precedence if it is set",
    "sinceVersion": "-",
    "mutability": "Env Variable",
    "deepDiveId": "conf-pyspark-worker"
  },
  {
    "key": "PYSPARK_DRIVER_PYTHON",
    "section": "Environment Variables",
    "defaultVal": "(spark-env.sh)",
    "meaning": "Python binary executable to use for PySpark in driver only (default is `PYSPARK_PYTHON `). Property `spark.pyspark.driver.python ` take precedence if it is set",
    "sinceVersion": "-",
    "mutability": "Env Variable",
    "deepDiveId": "conf-pyspark-worker"
  },
  {
    "key": "SPARKR_DRIVER_R",
    "section": "Environment Variables",
    "defaultVal": "(spark-env.sh)",
    "meaning": "R binary executable to use for SparkR shell (default is `R `). Property `spark.r.shell.command ` take precedence if it is set",
    "sinceVersion": "-",
    "mutability": "Env Variable"
  },
  {
    "key": "SPARK_LOCAL_IP",
    "section": "Environment Variables",
    "defaultVal": "(spark-env.sh)",
    "meaning": "IP address of the machine to bind to.",
    "sinceVersion": "-",
    "mutability": "Env Variable"
  },
  {
    "key": "SPARK_PUBLIC_DNS",
    "section": "Environment Variables",
    "defaultVal": "(spark-env.sh)",
    "meaning": "Hostname your Spark program will advertise to other machines.",
    "sinceVersion": "-",
    "mutability": "Env Variable"
  },
  {
    "key": "spark.shuffle.push.server.mergedShuffleFileManagerImpl",
    "section": "Push-Based Shuffle (Server)",
    "defaultVal": "org.apache.spark.network.shuffle. NoOpMergedShuffleFileManager",
    "meaning": "Class name of the implementation of `MergedShuffleFileManager `that manages push-based shuffle. This acts as a server side config to disable or enable push-based shuffle. By default, push-based shuffle is disabled at the server side. To enable push-based shuffle on the server side, set this config to `org.apache.spark.network.shuffle.RemoteBlockPushResolver `",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.push.server.minChunkSizeInMergedShuffleFile",
    "section": "Push-Based Shuffle (Server)",
    "defaultVal": "2m",
    "meaning": "The minimum size of a chunk when dividing a merged shuffle file into multiple chunks during push-based shuffle. A merged shuffle file consists of multiple small shuffle blocks. Fetching the complete merged shuffle file in a single disk I/O increases the memory requirements for both the clients and the external shuffle services. Instead, the external shuffle service serves the merged file in `MB-sized chunks ` . This configuration controls how big a chunk can get. A corresponding index file for each merged shuffle file will be generated indicating chunk boundaries. Setting this too high would increase the memory requirements on both the clients and the external shuffle service. Setting this too low would increase the overall number of RPC requests to external shuffle service unnecessarily.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.push.server.mergedIndexCacheSize",
    "section": "Push-Based Shuffle (Server)",
    "defaultVal": "100m",
    "meaning": "The maximum size of cache in memory which could be used in push-based shuffle for storing merged index files. This cache is in addition to the one configured via `spark.shuffle.service.index.cache.size ` .",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.push.enabled",
    "section": "Push-Based Shuffle (Client)",
    "defaultVal": "false",
    "meaning": "Set to true to enable push-based shuffle on the client side and works in conjunction with the server side flag `spark.shuffle.push.server.mergedShuffleFileManagerImpl ` .",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.push.finalize.timeout",
    "section": "Push-Based Shuffle (Client)",
    "defaultVal": "10s",
    "meaning": "The amount of time driver waits in seconds, after all mappers have finished for a given shuffle map stage, before it sends merge finalize requests to remote external shuffle services. This gives the external shuffle services extra time to merge blocks. Setting this too long could potentially lead to performance regression.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.push.maxRetainedMergerLocations",
    "section": "Push-Based Shuffle (Client)",
    "defaultVal": "500",
    "meaning": "Maximum number of merger locations cached for push-based shuffle. Currently, merger locations are hosts of external shuffle services responsible for handling pushed blocks, merging them and serving merged blocks for later shuffle fetch.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.push.mergersMinThresholdRatio",
    "section": "Push-Based Shuffle (Client)",
    "defaultVal": "0.05",
    "meaning": "Ratio used to compute the minimum number of shuffle merger locations required for a stage based on the number of partitions for the reducer stage. For example, a reduce stage which has 100 partitions and uses the default value 0.05 requires at least 5 unique merger locations to enable push-based shuffle.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.push.mergersMinStaticThreshold",
    "section": "Push-Based Shuffle (Client)",
    "defaultVal": "5",
    "meaning": "The static threshold for number of shuffle push merger locations should be available in order to enable push-based shuffle for a stage. Note this config works in conjunction with `spark.shuffle.push.mergersMinThresholdRatio `. Maximum of `spark.shuffle.push.mergersMinStaticThreshold `and `spark.shuffle.push.mergersMinThresholdRatio ` ratio number of mergers needed to enable push-based shuffle for a stage. For example: with 1000 partitions for the child stage with spark.shuffle.push.mergersMinStaticThreshold as 5 and spark.shuffle.push.mergersMinThresholdRatio set to 0.05, we would need at least 50 mergers to enable push-based shuffle for that stage.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.push.numPushThreads",
    "section": "Push-Based Shuffle (Client)",
    "defaultVal": "(none)",
    "meaning": "Specify the number of threads in the block pusher pool. These threads assist in creating connections and pushing blocks to remote external shuffle services. By default, the threadpool size is equal to the number of spark executor cores.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.push.maxBlockSizeToPush",
    "section": "Push-Based Shuffle (Client)",
    "defaultVal": "1m",
    "meaning": "The max size of an individual block to push to the remote external shuffle services. Blocks larger than this threshold are not pushed to be merged remotely. These shuffle blocks will be fetched in the original manner. Setting this too high would result in more blocks to be pushed to remote external shuffle services but those are already efficiently fetched with the existing mechanisms resulting in additional overhead of pushing the large blocks to remote external shuffle services. It is recommended to set `spark.shuffle.push.maxBlockSizeToPush `lesser than `spark.shuffle.push.maxBlockBatchSize ` config's value. Setting this too low would result in lesser number of blocks getting merged and directly fetched from mapper external shuffle service results in higher small random reads affecting overall disk I/O performance.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.push.maxBlockBatchSize",
    "section": "Push-Based Shuffle (Client)",
    "defaultVal": "3m",
    "meaning": "The max size of a batch of shuffle blocks to be grouped into a single push request. Default is set to `3m `in order to keep it slightly higher than `spark.storage.memoryMapThreshold `default which is `2m ` as it is very likely that each batch of block gets memory mapped which incurs higher overhead.",
    "sinceVersion": "3.2.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.push.merge.finalizeThreads",
    "section": "Push-Based Shuffle (Client)",
    "defaultVal": "8",
    "meaning": "Number of threads used by driver to finalize shuffle merge. Since it could potentially take seconds for a large shuffle to finalize, having multiple threads helps driver to handle concurrent shuffle merge finalize requests when push-based shuffle is enabled.",
    "sinceVersion": "3.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.push.minShuffleSizeToWait",
    "section": "Push-Based Shuffle (Client)",
    "defaultVal": "500m",
    "meaning": "Driver will wait for merge finalization to complete only if total shuffle data size is more than this threshold. If total shuffle size is less, driver will immediately finalize the shuffle output.",
    "sinceVersion": "3.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.shuffle.push.minCompletedPushRatio",
    "section": "Push-Based Shuffle (Client)",
    "defaultVal": "1.0",
    "meaning": "Fraction of minimum map partitions that should be push complete before driver starts shuffle merge finalization during push based shuffle.",
    "sinceVersion": "3.3.0",
    "mutability": "App / SparkConf"
  },
  {
    "key": "spark.log.structuredLogging.enabled",
    "section": "Spark UI",
    "defaultVal": "false",
    "meaning": "Enables Spark 4.0+ structured logging using the Log4j2 JSON Template Layout so MDC context (`executor_id`, `task_name`, `stage_id`) can be queried directly via `spark.read.schema(SPARK_LOG_SCHEMA).json(...)`.",
    "sinceVersion": "4.0.0",
    "mutability": "JVM / Deploy-Time",
    "deepDiveId": "conf-eventlog-ui"
  }
];
