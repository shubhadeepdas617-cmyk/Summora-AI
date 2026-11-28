/** @type {import('next').NextConfig} */
const path = require('path');
module.exports = {
  // Use a custom directory for the build output to avoid permission issues on OneDrive
  distDir: '.next_build',
  // Enable strict mode and other defaults if needed
  reactStrictMode: true,
};
