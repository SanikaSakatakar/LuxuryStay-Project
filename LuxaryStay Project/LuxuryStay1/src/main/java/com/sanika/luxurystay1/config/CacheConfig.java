package com.sanika.luxurystay1.config;

import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Configuration;

// Enables Spring's @Cacheable/@CacheEvict annotations. The actual cache
// backend (in-memory "simple" vs real Redis) is chosen purely by the
// spring.cache.type property — see application.properties — so this class
// never has to know which one is active.
@Configuration
@EnableCaching
public class CacheConfig {
}
