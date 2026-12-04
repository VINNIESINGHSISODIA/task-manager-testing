// Deletes the old test database so every test run starts clean
const fs = require('fs');
if (fs.existsSync('test.db')) fs.unlinkSync('test.db');
console.log('Test database reset');
