const { register, collectDefaultMetrics, Counter, Histogram, Gauge } = require('prom-client');
const logger = require('../utils/logger');

class MetricsCollector {
  constructor(vmClient) {
    this.vmClient = vmClient;
    this.collectInterval = null;
    this.defaultMetricsInterval = null;

    collectDefaultMetrics({
      register,
      timeout: 5000,
      gcDurationBuckets: [0.001, 0.01, 0.1, 1, 2, 5]
    });

    this.httpRequestsTotal = new Counter({
      name: 'http_requests_total',
      help: 'Total number of HTTP requests',
      labelNames: ['method', 'route', 'status_code'],
      register
    });

    this.httpRequestDuration = new Histogram({
      name: 'http_request_duration_seconds',
      help: 'Duration of HTTP requests in seconds',
      labelNames: ['method', 'route'],
      buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5],
      register
    });

    this.activeConnections = new Gauge({
      name: 'active_connections_total',
      help: 'Total number of active connections',
      register
    });

    this.customBusinessMetric = new Counter({
      name: 'business_events_total',
      help: 'Total number of business events',
      labelNames: ['event_type', 'source'],
      register
    });

    this.systemLoad = new Gauge({
      name: 'system_load_average',
      help: 'System load average',
      labelNames: ['period'],
      register
    });
  }

  startCollection() {
    logger.info('Starting metrics collection...');

    this.collectInterval = setInterval(async () => {
      try {
        await this.collectSystemMetrics();
        const metrics = await register.metrics();
        await this.sendMetricsToVM(metrics);
      } catch (error) {
        logger.error('Error collecting metrics:', error.message);
      }
    }, 30000);

    logger.info('Metrics collection started');
  }

  stopCollection() {
    if (this.collectInterval) {
      clearInterval(this.collectInterval);
      this.collectInterval = null;
      logger.info('Metrics collection stopped');
    }
  }

  async collectSystemMetrics() {
    try {
      const os = require('os');
      
      const loadAvg = os.loadavg();
      this.systemLoad.set({ period: '1m' }, loadAvg[0]);
      this.systemLoad.set({ period: '5m' }, loadAvg[1]);
      this.systemLoad.set({ period: '15m' }, loadAvg[2]);

      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      const usedMem = totalMem - freeMem;
      
      logger.debug('System metrics collected');
    } catch (error) {
      logger.error('Error collecting system metrics:', error.message);
    }
  }

  async sendMetricsToVM(metricsText) {
    try {
      await this.vmClient.importPrometheusMetrics(metricsText);
      logger.debug('Metrics sent to VictoriaMetrics successfully');
    } catch (error) {
      logger.error('Failed to send metrics to VictoriaMetrics:', error.message);
    }
  }

  recordHttpRequest(method, route, statusCode, duration) {
    this.httpRequestsTotal.inc({
      method: method.toUpperCase(),
      route,
      status_code: statusCode.toString()
    });

    this.httpRequestDuration.observe({
      method: method.toUpperCase(),
      route
    }, duration);
  }

  recordBusinessEvent(eventType, source = 'api') {
    this.customBusinessMetric.inc({
      event_type: eventType,
      source
    });
  }

  updateActiveConnections(count) {
    this.activeConnections.set(count);
  }

  async getMetrics() {
    return await register.metrics();
  }

  getMetricValue(metricName) {
    const metric = register.getSingleMetric(metricName);
    return metric ? metric.get() : null;
  }

  resetMetrics() {
    register.resetMetrics();
    logger.info('All metrics reset');
  }

  createCounter(name, help, labelNames = []) {
    return new Counter({
      name,
      help,
      labelNames,
      register
    });
  }

  createGauge(name, help, labelNames = []) {
    return new Gauge({
      name,
      help,
      labelNames,
      register
    });
  }

  createHistogram(name, help, labelNames = [], buckets = []) {
    return new Histogram({
      name,
      help,
      labelNames,
      buckets: buckets.length > 0 ? buckets : [0.1, 0.5, 1, 2, 5, 10],
      register
    });
  }
}

module.exports = MetricsCollector;const { register, collectDefaultMetrics, Counter, Histogram, Gauge } = require('prom-client');
const logger = require('../utils/logger');

class MetricsCollector {
  constructor(vmClient) {
    this.vmClient = vmClient;
    this.collectInterval = null;
    this.defaultMetricsInterval = null;

    // Enable default metrics collection
    collectDefaultMetrics({
      register,
      timeout: 5000,
      gcDurationBuckets: [0.001, 0.01, 0.1, 1, 2, 5]
    });

    // Custom metrics
    this.httpRequestsTotal = new Counter({
      name: 'http_requests_total',
      help: 'Total number of HTTP requests',
      labelNames: ['method', 'route', 'status_code'],
      register
    });

    this.httpRequestDuration = new Histogram({
      name: 'http_request_duration_seconds',
      help: 'Duration of HTTP requests in seconds',
      labelNames: ['method', 'route'],
      buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5],
      register
    });

    this.activeConnections = new Gauge({
      name: 'active_connections_total',
      help: 'Total number of active connections',
      register
    });

    this.customBusinessMetric = new Counter({
      name: 'business_events_total',
      help: 'Total number of business events',
      labelNames: ['event_type', 'source'],
      register
    });

    this.systemLoad = new Gauge({
      name: 'system_load_average',
      help: 'System load average',
      labelNames: ['period'],
      register
    });
  }

  /**
   * Start collecting and sending metrics to VictoriaMetrics
   */
  startCollection() {
    logger.info('Starting metrics collection...');

    // Collect system metrics every 30 seconds
    this.collectInterval = setInterval(async () => {
      try {
        await this.collectSystemMetrics();
        const metrics = await register.metrics();
        await this.sendMetricsToVM(metrics);
      } catch (error) {
        logger.error('Error collecting metrics:', error.message);
      }
    }, 30000);

    logger.info('Metrics collection started');
  }

  /**
   * Stop metrics collection
   */
  stopCollection() {
    if (this.collectInterval) {
      clearInterval(this.collectInterval);
      this.collectInterval = null;
      logger.info('Metrics collection stopped');
    }
  }

  /**
   * Collect custom system metrics
   */
  async collectSystemMetrics() {
    try {
      const os = require('os');
      
      // System load averages
      const loadAvg = os.loadavg();
      this.systemLoad.set({ period: '1m' }, loadAvg[0]);
      this.systemLoad.set({ period: '5m' }, loadAvg[1]);
      this.systemLoad.set({ period: '15m' }, loadAvg[2]);

      // Memory usage
      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      const usedMem = totalMem - freeMem;
      
      // You can add more system metrics here
      logger.debug('System metrics collected');
    } catch (error) {
      logger.error('Error collecting system metrics:', error.message);
    }
  }

  /**
   * Send metrics to VictoriaMetrics
   */
  async sendMetricsToVM(metricsText) {
    try {
      await this.vmClient.importPrometheusMetrics(metricsText);
      logger.debug('Metrics sent to VictoriaMetrics successfully');
    } catch (error) {
      logger.error('Failed to send metrics to VictoriaMetrics:', error.message);
    }
  }

  /**
   * Record HTTP request metrics
   */
  recordHttpRequest(method, route, statusCode, duration) {
    this.httpRequestsTotal.inc({
      method: method.toUpperCase(),
      route,
      status_code: statusCode.toString()
    });

    this.httpRequestDuration.observe({
      method: method.toUpperCase(),
      route
    }, duration);
  }

  /**
   * Record business event
   */
  recordBusinessEvent(eventType, source = 'api') {
    this.customBusinessMetric.inc({
      event_type: eventType,
      source
    });
  }

  /**
   * Update active connections count
   */
  updateActiveConnections(count) {
    this.activeConnections.set(count);
  }

  /**
   * Get current metrics in Prometheus format
   */
  async getMetrics() {
    return await register.metrics();
  }

  /**
   * Get specific metric values
   */
  getMetricValue(metricName) {
    const metric = register.getSingleMetric(metricName);
    return metric ? metric.get() : null;
  }

  /**
   * Reset all metrics
   */
  resetMetrics() {
    register.resetMetrics();
    logger.info('All metrics reset');
  }

  /**
   * Create a custom counter metric
   */
  createCounter(name, help, labelNames = []) {
    return new Counter({
      name,
      help,
      labelNames,
      register
    });
  }

  /**
   * Create a custom gauge metric
   */
  createGauge(name, help, labelNames = []) {
    return new Gauge({
      name,
      help,
      labelNames,
      register
    });
  }

  /**
   * Create a custom histogram metric
   */
  createHistogram(name, help, labelNames = [], buckets = []) {
    return new Histogram({
      name,
      help,
      labelNames,
      buckets: buckets.length > 0 ? buckets : [0.1, 0.5, 1, 2, 5, 10],
      register
    });
  }
}

module.exports = MetricsCollector;