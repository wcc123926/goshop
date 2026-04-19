const bcrypt = require('bcryptjs');

const password = 'test123456';
const seedHash = '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5E';

console.log('=== 验证种子数据中的密码哈希 ===');
console.log('密码: test123456');
console.log('种子哈希:', seedHash);
console.log();

bcrypt.compare(password, seedHash, function(err, result) {
    if (err) {
        console.error('❌ 验证失败:', err.message);
        generateNewHash();
        return;
    }
    
    if (result) {
        console.log('✅ 种子数据中的哈希可以匹配密码 "test123456"');
    } else {
        console.log('❌ 种子数据中的哈希无法匹配密码 "test123456"');
        generateNewHash();
    }
});

function generateNewHash() {
    console.log();
    console.log('=== 生成新的密码哈希 ===');
    
    bcrypt.hash(password, 10, function(err, newHash) {
        if (err) {
            console.error('生成哈希失败:', err);
            return;
        }
        
        console.log('新哈希:', newHash);
        console.log();
        
        bcrypt.compare(password, newHash, function(err, result) {
            if (result) {
                console.log('✅ 新哈希验证成功');
                console.log();
                console.log('=== SQL 更新语句 ===');
                console.log(`UPDATE users SET password = '${newHash}' WHERE email = 'admin@goshop.com';`);
                console.log(`UPDATE users SET password = '${newHash}' WHERE email LIKE 'customer%@goshop.com';`);
            } else {
                console.log('❌ 新哈希验证失败');
            }
        });
    });
}
