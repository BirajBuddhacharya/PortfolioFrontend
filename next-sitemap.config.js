/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: 'birajbuddhacharya.com.np', // Replace with your site’s URL
  generateRobotsTxt: true, // Automatically generates a robots.txt file
  exclude: ['/studio-7f3c9a/*', '/share/*'], // keep private areas out of sitemap.xml
  robotsTxtOptions: {
    policies: [
      { userAgent: '*', allow: '/', disallow: ['/share/', '/studio-7f3c9a'] },
    ],
  },
};