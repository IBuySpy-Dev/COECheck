const gulp = require('gulp');
const concat = require('gulp-concat');
const sass = require('gulp-sass')(require('sass'));
const sourcemaps = require('gulp-sourcemaps');
const uglify = require('gulp-uglify');
const imagemin = require('gulp-imagemin');
const jshint = require('gulp-jshint');
const del = require('del');
const fs = require('fs');
const minimist = require('minimist');
const path = require('path');

const paths = {
    scripts: [
        './public/node_modules/angular-applicationinsights/build/angular-applicationinsights.min.js',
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

// Scripts
function scripts() {
    return gulp.src(paths.scripts)
        .pipe(jshint())
        .pipe(jshint.reporter('default'))
        .pipe(sourcemaps.init())
        .pipe(uglify())
        .pipe(concat('app.js'))
        .pipe(sourcemaps.write())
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
        .pipe(imagemin())
        .pipe(gulp.dest(imgDst));
}

// Watch
function watchFiles() {
    gulp.watch(paths.scripts, scripts);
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
const build = gulp.series(gulp.parallel(imageminTask, sassTask, scripts));

exports.scripts = scripts;
exports.sass = sassTask;
exports.imagemin = imageminTask;
exports.watch = watchFiles;
exports.default = build;