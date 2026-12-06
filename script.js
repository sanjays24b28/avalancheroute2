(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const app = new window.AvalancheRoute.GameController();
    window.AvalancheRoute.instance = app;
    app.start();
  });
})();
