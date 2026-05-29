// Sample app exercising the (intentionally vulnerable) dependencies.
// The point of the demo is that `npm install` never succeeds once a
// JFrog Curation policy blocks these packages on the curated remote,
// so this code is here mainly to make the project realistic.
const _ = require('lodash');
const handlebars = require('handlebars');
const moment = require('moment');

const data = { user: 'JFrog', time: moment().format('YYYY-MM-DD HH:mm:ss') };
const template = handlebars.compile('Hello {{user}} — built at {{time}}');

console.log(template(data));
console.log('lodash version in use:', _.VERSION);
