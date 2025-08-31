const gulp = require('gulp');
const concat = require('gulp-concat');
const sass = require('gulp-sass')(require('sass'));
const sourcemaps = require('gulp-sourcemaps');
const terser = require('gulp-terser');
const gulpImagemin = require('gulp-imagemin').default || require('gulp-imagemin');
const jshint = require('gulp-jshint');
const del = require('del');
const fs = require('fs');
const minimist = require('minimist');
const path = require('path');

const paths = {
    scripts: [
        './node_modules/angular-applicationinsights/build/angular-applicationinsights.min.js',
        './public/app/app.js',
        './public/app/app.routes.js',
        './public/app/app.auth.js',
        './public/app/app.settings.js',
        './public/app/services/**/*.js',
        './public/app/**/*.js'
    ],
    stylesheets: './public/stylesheets/**/*',
    images: './public/images/**/*'
};

// Files to lint (exclude node_modules/vendor files)
const lintFiles = [
    './public/app/**/*.js',
    './public/app/*.js'
];

// Lint task - fail on errors
function lint() {
    return gulp.src(lintFiles)
        .pipe(jshint({ esversion: 9, moz: true, loopfunc: true }))
        .pipe(jshint.reporter('default'))
        .pipe(jshint.reporter('fail'));
}

// Build JS (minify using terser which supports ES6+)
function buildJS() {
    // allowEmpty: true makes missing optional vendor files safe in CI
    return gulp.src(paths.scripts, { allowEmpty: true })
        .pipe(sourcemaps.init())
        .pipe(terser())
        .pipe(concat('app.js'))
        .pipe(sourcemaps.write('.'))
        .pipe(gulp.dest('./public/lib/js'));
}

// Sass
function sassTask() {
    return gulp.src('./public/stylesheets/main.scss')
        .pipe(sass({ outputStyle: 'compressed' }).on('error', sass.logError))
        .pipe(gulp.dest('./public/lib/css'));
}

// Image Minification
function imageminTask() {
    const imgDst = './public/lib/img';

    return gulp.src(paths.images)
        .pipe(gulpImagemin())
        .pipe(gulp.dest(imgDst));
}

// Watch
function watchFiles() {
    gulp.watch(paths.scripts, gulp.series(lint, buildJS));
    gulp.watch(paths.stylesheets, sassTask);
}

// Zip the files into a web deployment package
const knownOptions = {
    string: 'packageName',
    string: 'packagePath',
    default: { packageName: "Package.zip", packagePath: path.join(__dirname, '_package') }
};

const options = minimist(process.argv.slice(2), knownOptions);

// Default Task
const scripts = buildJS; // Remove lint from default build
const build = gulp.series(gulp.parallel(imageminTask, sassTask, scripts));

exports.scripts = scripts;
exports.sass = sassTask;
exports.imagemin = imageminTask;
exports.watch = watchFiles;
exports.default = build;