const router = require('express').Router();
const { requireOwner } = require('../middlewares/session');
const demoController = require('../controllers/demo.controller');

router.get('/demo', requireOwner, demoController.renderHub);
router.get('/demo/validasi-server-side', requireOwner, demoController.showValidasiForm);
router.post('/demo/validasi-server-side', requireOwner, demoController.handleValidasiDemo);
router.get('/demo/sanitasi', requireOwner, demoController.showSanitasiForm);
router.post('/demo/sanitasi', requireOwner, demoController.handleSanitasiDemo);

if (require('../middlewares/localDemo').enabled()) {
  const demoUnsafeController = require('../controllers/demo.unsafe.controller');
  const { requireLocalDemo } = require('../middlewares/localDemo');
  router.get('/demo/escape-html', requireOwner, requireLocalDemo, demoUnsafeController.escapeHtmlDemo);
  router.get('/demo/sql-injection', requireOwner, requireLocalDemo, demoUnsafeController.sqlInjectionDemo);
  router.get('/demo/xss', requireOwner, requireLocalDemo, demoUnsafeController.xssDemo);
  router.get('/demo/raw-frame', requireOwner, requireLocalDemo, demoUnsafeController.rawFrame);
} else {
  router.get(
    ['/demo/escape-html', '/demo/sql-injection', '/demo/xss'],
    requireOwner,
    demoController.showDisabledDemo
  );
}

module.exports = router;
