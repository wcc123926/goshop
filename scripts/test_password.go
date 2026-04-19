package main

import (
	"fmt"
	"golang.org/x/crypto/bcrypt"
)

func main() {
	password := "test123456"
	seedHash := "$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5E"

	// 测试种子数据中的哈希是否能匹配密码
	err := bcrypt.CompareHashAndPassword([]byte(seedHash), []byte(password))
	if err != nil {
		fmt.Printf("种子数据中的哈希无法匹配密码 'test123456': %v\n", err)
	} else {
		fmt.Println("种子数据中的哈希可以匹配密码 'test123456'")
	}

	// 生成一个新的正确的哈希
	newHash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		fmt.Printf("生成哈希失败: %v\n", err)
		return
	}
	fmt.Printf("\n为密码 'test123456' 生成的新哈希:\n%s\n", string(newHash))

	// 验证新哈希
	err = bcrypt.CompareHashAndPassword(newHash, []byte(password))
	if err != nil {
		fmt.Printf("新哈希验证失败: %v\n", err)
	} else {
		fmt.Println("新哈希验证成功")
	}
}
