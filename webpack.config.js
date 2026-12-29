const path = require('path');
const webpack = require('webpack');

/*
 * Webpack Plugins
 */
const fs = require('fs');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

// Writes the manifest that flask-webpack reads: logical names ("main_js.js") mapped to hashed files.
class FlaskManifestPlugin {
  constructor(file, publicPath) {
    this.file = file;
    this.publicPath = publicPath;
  }

  apply(compiler) {
    compiler.hooks.done.tap('FlaskManifestPlugin', (stats) => {
      const entrypoints = stats.toJson({ all: false, entrypoints: true }).entrypoints;
      const assets = {};
      Object.keys(entrypoints).forEach((name) => {
        entrypoints[name].assets.forEach((asset) => {
          if (asset.name.endsWith('.js')) assets[`${name}.js`] = asset.name;
          if (asset.name.endsWith('.css')) assets[`${name}.css`] = asset.name;
        });
      });
      fs.mkdirSync(require('path').dirname(this.file), { recursive: true });
      fs.writeFileSync(this.file, JSON.stringify({ publicPath: this.publicPath, assets }, null, 2));
    });
  }
}

// take debug mode from the environment
const debug = (process.env.NODE_ENV !== 'production');

// Development asset host (webpack dev server)
const publicHost = debug ? 'http://localhost:2992' : '';

const rootAssetPath = path.join(__dirname, 'assets');

module.exports = {
  // configuration
  context: __dirname,
  mode: debug ? 'development' : 'production',
  entry: {
    main_js: './assets/js/main',
    main_css: [
      path.join(__dirname, 'node_modules', 'font-awesome', 'css', 'font-awesome.css'),
      path.join(__dirname, 'node_modules', 'bootstrap', 'dist', 'css', 'bootstrap.css'),
      path.join(__dirname, 'assets', 'css', 'style.css'),
    ],
  },
  output: {
    path: path.join(__dirname, 'TraderPy', 'static', 'build'),
    publicPath: `${publicHost}/static/build/`,
    filename: '[name].[contenthash].js',
    chunkFilename: '[id].[contenthash].js',
  },
  resolve: {
    extensions: ['.js', '.jsx', '.css'],
  },
  devtool: 'source-map',
  devServer: {
    headers: { 'Access-Control-Allow-Origin': '*' },
  },
  module: {
    rules: [
      { test: /\.html$/, loader: 'raw-loader' },
      { test: /\.less$/, use: [MiniCssExtractPlugin.loader, 'css-loader', 'less-loader'] },
      { test: /\.css$/, use: [MiniCssExtractPlugin.loader, 'css-loader'] },
      { test: /\.woff(2)?(\?v=[0-9]\.[0-9]\.[0-9])?$/, loader: 'url-loader', options: { limit: 10000, mimetype: 'application/font-woff' } },
      { test: /\.(ttf|eot|svg|png|jpe?g|gif|ico)(\?.*)?$/i,
        loader: 'file-loader', options: { context: rootAssetPath, name: '[path][name].[contenthash].[ext]' } },
      { test: /\.js$/, exclude: /node_modules/, loader: 'babel-loader', options: { presets: ['@babel/preset-env'], cacheDirectory: true } },
    ],
  },
  plugins: [
    new MiniCssExtractPlugin({ filename: '[name].[contenthash].css' }),
    new webpack.ProvidePlugin({ $: 'jquery', jQuery: 'jquery' }),
    new FlaskManifestPlugin(path.join(__dirname, 'TraderPy', 'webpack', 'manifest.json'), `${publicHost}/static/build/`),
  ].concat(debug ? [] : [
    // production webpack plugins go here
    new webpack.DefinePlugin({
      'process.env': {
        NODE_ENV: JSON.stringify('production'),
      }
    }),
  ]),
};
