const axios = require('axios');
const logger = require('../utils/logger');

class VictoriaMetricsClient {
  constructor(config = {}) {
    this.baseURL = config.baseURL || 'http://localhost:8428';
    this.timeout = config.timeout || 10000;
    
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: this.timeout,
      headers: {
        'Content-Type': 'application/x-protobuf',
        'Content-Encoding': 'snappy',
        'X-Prometheus-Remote-Write-Version': '0.1.0'
      }
    });

    this.client.interceptors.request.use(
      (config) => {
        logger.debug(`VM Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        logger.error('VM Request Error:', error.message);
        return Promise.reject(error);
      }
    );

    this.client.interceptors.response.use(
      (response) => {
        logger.debug(`VM Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        logger.error('VM Response Error:', error.message);
        return Promise.reject(error);
      }
    );
  }

  async writeMetrics(metrics) {
    try {
      const response = await this.client.post('/api/v1/write', metrics);
      return response.data;
    } catch (error) {
      logger.error('Failed to write metrics:', error.message);
      throw error;
    }
  }

  async importPrometheusMetrics(metricsText) {
    try {
      const response = await this.client.post('/api/v1/import/prometheus', metricsText, {
        headers: {
          'Content-Type': 'text/plain'
        }
      });
      return response.data;
    } catch (error) {
      logger.error('Failed to import Prometheus metrics:', error.message);
      throw error;
    }
  }

  async query(query, time = null) {
    try {
      const params = { query };
      if (time) {
        params.time = time;
      }

      const response = await this.client.get('/api/v1/query', { params });
      return response.data;
    } catch (error) {
      logger.error('Failed to query metrics:', error.message);
      throw error;
    }
  }

  async queryRange(query, start, end, step = '1m') {
    try {
      const params = {
        query,
        start,
        end,
        step
      };

      const response = await this.client.get('/api/v1/query_range', { params });
      return response.data;
    } catch (error) {
      logger.error('Failed to query range:', error.message);
      throw error;
    }
  }

  async getLabels() {
    try {
      const response = await this.client.get('/api/v1/labels');
      return response.data;
    } catch (error) {
      logger.error('Failed to get labels:', error.message);
      throw error;
    }
  }

  async getLabelValues(labelName) {
    try {
      const response = await this.client.get(`/api/v1/label/${labelName}/values`);
      return response.data;
    } catch (error) {
      logger.error(`Failed to get values for label ${labelName}:`, error.message);
      throw error;
    }
  }

  async getSeries(match) {
    try {
      const params = {};
      if (match) {
        params['match[]'] = Array.isArray(match) ? match : [match];
      }

      const response = await this.client.get('/api/v1/series', { params });
      return response.data;
    } catch (error) {
      logger.error('Failed to get series:', error.message);
      throw error;
    }
  }

  async deleteMetrics(match) {
    try {
      const params = {
        'match[]': Array.isArray(match) ? match : [match]
      };

      const response = await this.client.post('/api/v1/admin/tsdb/delete_series', null, { params });
      return response.data;
    } catch (error) {
      logger.error('Failed to delete metrics:', error.message);
      throw error;
    }
  }

  async healthCheck() {
    try {
      const response = await this.client.get('/health');
      return {
        healthy: response.status === 200,
        status: response.status,
        data: response.data
      };
    } catch (error) {
      logger.error('Health check failed:', error.message);
      return {
        healthy: false,
        error: error.message
      };
    }
  }

  async getConfig() {
    try {
      const response = await this.client.get('/api/v1/status/config');
      return response.data;
    } catch (error) {
      logger.error('Failed to get config:', error.message);
      throw error;
    }
  }
}

module.exports = VictoriaMetricsClient;