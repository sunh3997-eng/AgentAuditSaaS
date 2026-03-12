/** @type {import('next').NextConfig} */
module.exports = {
  async rewrites() {
    return [{ source: '/api/:path*', destination: 'http://localhost:4100/api/:path*' }];
  },
};
