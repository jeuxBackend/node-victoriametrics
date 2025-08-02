const express = require('express');
const { register } = require('prom-client');
const logger = require('../utils/logger');
const VictoriaMetricsClient = require('../services/vmClient');

const router = express.Router();
const vmClient = new VictoriaMetricsClient({
  baseURL: process.env.VM_URL || 'http://localhost:8428'
});

router.get('/', async (req, res) => {
  try {
    const metrics = await register.metrics();
    res.set('Content-Type', register.contentType);
    res.send(metrics);
  } catch (error) {
    logger.error('Error getting metrics:', error.message);
    res.status(500).json({ error: 'Failed to get metrics' });
  }
});

router.get('/health', async (req, res) => {
  try {
    const health = await vmClient.healthCheck();
    res.json(health);
  } catch (error) {
    logger.error('Error checking VM health:', error.message);
    res.status(500).json({ error: error.message });
  }
});

router.post('/push', async (req, res) => {
  try {
    const { metrics } = req.body;
    
    if (!metrics) {
      return res.status(400).json({ error: 'Metrics data is required' });
    }

    await vmClient.importPrometheusMetrics(metrics);
    res.json({ message: 'Metrics pushed successfully' });
  } catch (error) {
    logger.error('Error pushing metrics:', error.message);
    res.status(500).json({ error: error.message });
  }
});

router.get('/labels', async (req, res) => {
  try {
    const labels = await vmClient.getLabels();
    res.json(labels);
  } catch (error) {
    logger.error('Error getting labels:', error.message);
    res.status(500).json({ error: error.message });
  }
});

router.get('/labels/:labelName/values', async (req, res) => {
  try {
    const { labelName } = req.params;
    const values = await vmClient.getLabelValues(labelName);
    res.json(values);
  } catch (error) {
    logger.error(`Error getting values for label ${req.params.labelName}:`, error.message);
    res.status(500).json({ error: error.message });
  }
});

router.get('/series', async (req, res) => {
  try {
    const { match } = req.query;
    const series = await vmClient.getSeries(match);
    res.json(series);
  } catch (error) {
    logger.error('Error getting series:', error.message);
    res.status(500).json({ error: error.message });
  }
});

router.delete('/series', async (req, res) => {
  try {
    const { match } = req.body;
    
    if (!match) {
      return res.status(400).json({ error: 'Match query is required' });
    }

    const result = await vmClient.deleteMetrics(match);
    res.json({ message: 'Metrics deleted successfully', result });
  } catch (error) {
    logger.error('Error deleting metrics:', error.message);
    res.status(500).json({ error: error.message });
  }
});

router.post('/sample', async (req, res) => {
  try {
    const timestamp = Date.now();
    const sampleMetrics = `
sample_counter_total{job="node-app",instance="localhost:3000"} ${Math.floor(Math.random() * 100)} ${timestamp}
sample_gauge{job="node-app",instance="localhost:3000",type="temperature"} ${(Math.random() * 40 + 10).toFixed(2)} ${timestamp}
sample_histogram_bucket{job="node-app",instance="localhost:3000",le="0.1"} ${Math.floor(Math.random() * 10)} ${timestamp}
sample_histogram_bucket{job="node-app",instance="localhost:3000",le="0.5"} ${Math.floor(Math.random() * 20)} ${timestamp}
sample_histogram_bucket{job="node-app",instance="localhost:3000",le="1.0"} ${Math.floor(Math.random() * 30)} ${timestamp}
sample_histogram_bucket{job="node-app",instance="localhost:3000",le="+Inf"} ${Math.floor(Math.random() * 50)} ${timestamp}
sample_histogram_count{job="node-app",instance="localhost:3000"} ${Math.floor(Math.random() * 50)} ${timestamp}
sample_histogram_sum{job="node-app",instance="localhost:3000"} ${(Math.random() * 100).toFixed(2)} ${timestamp}
    `.trim();

    await vmClient.importPrometheusMetrics(sampleMetrics);
    res.json({ 
      message: 'Sample metrics generated and pushed successfully',
      metrics: sampleMetrics
    });
  } catch (error) {
    logger.error('Error generating sample metrics:', error.message);
    res.status(500).json({ error: error.message });
  }
});

router.post('/reset', (req, res) => {
  try {
    register.resetMetrics();
    res.json({ message: 'All metrics reset successfully' });
  } catch (error) {
    logger.error('Error resetting metrics:', error.message);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;