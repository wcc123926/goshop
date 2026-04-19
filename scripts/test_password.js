const bcrypt = require('bcrypt');

const password = 'test123456';
const seedHash = '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5E';

// 测试种子数据中的哈希是否能匹配密码
bcrypt.compare(password, seedHash, function(err, result) {
    if (err) {
        console.error('验证失败:', err);
        return;
    }
    
    if (result) {
        console.log('✅ 种子数据中的哈希可以匹配密码 "test123456"');
    } else {
        console.log('❌ 种子数据中的哈希无法匹配密码 "test123456"');
        
        // 生成一个新的正确的哈希
        bcrypt.hash(password, 10, function(err, newHash) {
            if (err) {
                console.error('生成哈希失败:', err);
                return;
            }
            
            console.log('\n为密码 "test123456" 生成的新哈希:');
            console.log(newHash);
            
            // 验证新哈希
            bcrypt.compare(password, newHash, function(err, result) {
                if (result) {
                    console.log('\n✅ 新哈希验证成功');
                } else {
                    console.log('\n❌ 新哈希验证失败');
                }
            });
        });
    }
});
