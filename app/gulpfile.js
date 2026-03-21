const gulp = require("gulp");
const concat = require("gulp-concat");
const sass = require("gulp-sass")(require("sass"));
const sourcemaps = require("gulp-sourcemaps");
const terser = require("gulp-terser");
const jshint = require("gulp-jshint");
// const del = require("del"); // Removed - will use dynamic import
const fs = require("fs");
const minimist = require("minimist");
const path = require("path");

const paths = {
  scripts: [
    // Legacy AngularJS vendor — packages no longer installed; allowEmpty handles gracefully
    "./node_modules/angular-applicationinsights/build/angular-applicationinsights.min.js",
    "./public/app/app.js",
    "./public/app/app.routes.js",
    "./public/app/app.auth.js",
    "./public/app/app.settings.js",
    "./public/app/services/**/*.js",
    "./public/app/**/*.js",
  ],
  vendor: {
    // NOTE: These vendor packages are no longer installed (React migration).
    // The gulp tasks use { allowEmpty: true } so they produce empty bundles harmlessly.
    // Remove this entire vendor section once AngularJS is fully decommissioned.
    js: [
      "./node_modules/angular/angular.min.js",
      "./node_modules/angular-route/angular-route.min.js",
      "./node_modules/angular-animate/angular-animate.min.js",
      "./node_modules/angular-ui-bootstrap/dist/ui-bootstrap-tpls.min.js",
      "./node_modules/angular-ui-router/release/angular-ui-router.min.js",
      "./node_modules/jquery/dist/jquery.min.js",
      "./node_modules/bootstrap-sass/assets/javascripts/bootstrap.min.js",
      "./node_modules/lodash/lodash.min.js",
      "./node_modules/moment/min/moment.min.js",
    ],
    css: [
      "./node_modules/bootstrap-sass/assets/stylesheets/_bootstrap.scss",
      "./node_modules/font-awesome/css/font-awesome.min.css",
      "./node_modules/animate.css/animate.min.css",
    ],
  },
  stylesheets: "./public/stylesheets/**/*",
};

// Legacy CSS artifacts to purge (were removed from source control)
const legacyCss = [
  './public/lib/css/bootstrap-compatibility.css',
  './public/lib/css/bootstrap3-compat.css',
  './public/lib/css/bootstrap-minimal.css',
  './public/lib/css/page-wrapper.css'
];

// Files to lint (exclude node_modules/vendor files)
const lintFiles = ["./public/app/**/*.js", "./public/app/*.js"];

// Lint task - fail on errors
function lint() {
  return gulp
    .src(lintFiles)
    .pipe(jshint({ esversion: 9, moz: true, loopfunc: true }))
    .pipe(jshint.reporter("default"))
    .pipe(jshint.reporter("fail"));
}

// Build JS (minify using terser which supports ES6+)
function buildJS() {
  // allowEmpty: true makes missing optional vendor files safe in CI
  return gulp
    .src(paths.scripts, { allowEmpty: true })
    .pipe(sourcemaps.init())
    .pipe(terser())
    .pipe(concat("app.js"))
    .pipe(sourcemaps.write("."))
    .pipe(gulp.dest("./public/lib/js"));
}

// Sass
function sassTask() {
  return gulp
    .src("./public/stylesheets/main.scss")
    .pipe(sourcemaps.init())
    .pipe(sass({ outputStyle: "expanded" }).on("error", sass.logError))
    .pipe(sourcemaps.write('.'))
    .pipe(gulp.dest("./public/lib/css"));
}

// Clean legacy css artifacts
function cleanLegacyCss(done) {
  let removed = 0;
  legacyCss.forEach(file => {
    if (fs.existsSync(file)) {
      try { fs.unlinkSync(file); removed++; } catch (e) { /* ignore */ }
    }
  });
  console.log(`Cleaned ${removed} legacy css file(s).`);
  done();
}

// (Removed) Image copy task was redundant (source == destination). Images live directly under public/images.
// If in future you introduce an optimization or a different source folder (e.g., public/assets-images),
// reintroduce a dedicated task that writes to public/images.

// Build vendor JS files
function buildVendorJS() {
  return gulp
    .src(paths.vendor.js, { allowEmpty: true })
    .pipe(concat("vendor.js"))
    .pipe(gulp.dest("./public/lib/js"));
}

// Copy vendor CSS files
function buildVendorCSS() {
  return gulp
    .src(paths.vendor.css, { allowEmpty: true })
    .pipe(gulp.dest("./public/lib/css"));
}

// Watch
function watchFiles() {
  gulp.watch(paths.scripts, gulp.series(lint, buildJS));
  gulp.watch(paths.stylesheets, sassTask);
}

// Zip the files into a web deployment package
const knownOptions = {
  string: "packageName",
  string: "packagePath",
  default: {
    packageName: "Package.zip",
    packagePath: path.join(__dirname, "_package"),
  },
};

const options = minimist(process.argv.slice(2), knownOptions);

//Default Task
const scripts = buildJS; // Remove lint from default build
const vendors = gulp.parallel(buildVendorJS, buildVendorCSS);
const build = gulp.series(
  cleanLegacyCss,
  gulp.parallel(sassTask, scripts, vendors)
);

exports.scripts = scripts;
exports.vendors = vendors;
exports.sass = sassTask;
exports.cleanCss = cleanLegacyCss;
// images task intentionally omitted (see note above)
exports.watch = watchFiles;
exports.default = build;
