const process = require('process');
const urlstr = process.argv[2] || '';
const whatToGet = process.argv[3] || '';

if (urlstr) {
  try {
    const url = new URL(urlstr);
    switch (whatToGet) {
      case 'hash':
        console.log(url.hash);
        break;
      case 'host':
        console.log(url.host);
        break;
      case 'hostname':
        console.log(url.hostname);
        break;
      case 'href':
        console.log(url.href);
        break;
      case 'origin':
        console.log(url.origin);
        break;
      case 'password':
        console.log(url.password);
        break;
      case 'pathname':
        console.log(url.pathname);
        break;
      case 'port':
        console.log(url.port);
        break;
      case 'protocol':
        console.log(url.protocol);
        break;
      case 'search':
        console.log(url.search);
        break;
      case 'username':
        console.log(url.username);
      default:
        exit(1);
        break;
    }
    exit(0);
  } catch (e) {
    // ignore error
  }
}
process.exit(1);
