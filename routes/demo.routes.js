const router = require('express').Router();
const { requireOwner } = require('../middlewares/session');
const demoController = require('../controllers/demo.controller');

router.get('/demo', requireOwner, demoController.renderHub);
router.get('/demo/validasi-server-side', requireOwner, demoController.showValidasiForm);
router.post('/demo/validasi-server-side', requireOwner, demoController.handleValidasiDemo);
router.get('/demo/sanitasi', requireOwner, demoController.showSanitasiForm);
router.post('/demo/sanitasi', requireOwner, demoController.handleSanitasiDemo);

if (process.env.ENABLE_VULN_DEMO === 'true') {
  const demoUnsafeController = require('../controllers/demo.unsafe.controller');
  router.get('/demo/escape-html', requireOwner, demoUnsafeController.escapeHtmlDemo);
  router.get('/demo/sql-injection', requireOwner, demoUnsafeController.sqlInjectionDemo);
  router.get('/demo/xss', requireOwner, demoUnsafeController.xssDemo);
} else {
  router.get(
    ['/demo/escape-html', '/demo/sql-injection', '/demo/xss'],
    requireOwner,
    demoController.showDisabledDemo
  );
}

module.exports = router;
