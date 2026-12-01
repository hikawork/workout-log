/**
 * theme-init.js
 * 안내/문서 페이지에서 저장된 테마를 CSP 준수 방식으로 적용
 */
(function () {
  var ALLOWED_THEMES = {
    dark: true,
    light: true,
    spring: true,
    summer: true,
    autumn: true,
    winter: true,
  };
  try {
    var savedTheme = localStorage.getItem('workout_app_theme_v1') || 'dark';
    var safeTheme = Object.prototype.hasOwnProperty.call(ALLOWED_THEMES, savedTheme)
      ? savedTheme
      : 'dark';
    document.documentElement.setAttribute('data-theme', safeTheme);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
