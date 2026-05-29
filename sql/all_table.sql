-- =========================
-- 个人音乐播放器数据库设计
-- MySQL 8+
-- =========================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- =========================
-- 用户表
-- =========================
DROP TABLE IF EXISTS `user`;

CREATE TABLE `user` (
    `id` BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '用户ID',

    `username` VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',

    `password` VARCHAR(255) NOT NULL COMMENT '密码',

    `nickname` VARCHAR(50) COMMENT '昵称',

    `avatar_url` VARCHAR(255) COMMENT '头像URL',

    `email` VARCHAR(100) COMMENT '邮箱',

    `status` TINYINT DEFAULT 1 COMMENT '状态：1正常 0禁用',

    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',

    `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- =========================
-- 音乐表
-- =========================
DROP TABLE IF EXISTS `music`;

CREATE TABLE `music` (
    `id` BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '音乐ID',

    `music_name` VARCHAR(100) NOT NULL COMMENT '歌曲名称',

    `artist_name` VARCHAR(100) COMMENT '歌手名称',

    `album_name` VARCHAR(100) COMMENT '专辑名称',

    `duration` INT COMMENT '时长(秒)',

    `cover_url` VARCHAR(255) COMMENT '封面URL',

    `music_url` VARCHAR(255) NOT NULL COMMENT '音乐文件URL',

    `lyric_url` VARCHAR(255) COMMENT '歌词文件URL',

    `lyric_offset` INT DEFAULT 0 COMMENT '歌词偏移量(毫秒)，正数表示延迟，负数表示提前',

    `file_size` BIGINT COMMENT '文件大小(byte)',

    `play_count` BIGINT DEFAULT 0 COMMENT '播放次数',

    `upload_user_id` BIGINT COMMENT '上传用户ID',

    `status` TINYINT DEFAULT 1 COMMENT '状态：1正常 0删除',

    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',

    `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',

    INDEX idx_music_name(`music_name`),

    INDEX idx_artist_name(`artist_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='音乐表';

-- =========================
-- 歌单表
-- =========================
DROP TABLE IF EXISTS `playlist`;

CREATE TABLE `playlist` (
    `id` BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '歌单ID',

    `playlist_name` VARCHAR(100) NOT NULL COMMENT '歌单名称',

    `description` VARCHAR(500) COMMENT '歌单描述',

    `cover_url` VARCHAR(255) COMMENT '歌单封面',

    `user_id` BIGINT NOT NULL COMMENT '创建用户ID',

    `is_public` TINYINT DEFAULT 1 COMMENT '是否公开：1公开 0私密',

    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',

    `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',

    INDEX idx_user_id(`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='歌单表';

-- =========================
-- 歌单音乐关联表
-- =========================
DROP TABLE IF EXISTS `playlist_music`;

CREATE TABLE `playlist_music` (
    `id` BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',

    `playlist_id` BIGINT NOT NULL COMMENT '歌单ID',

    `music_id` BIGINT NOT NULL COMMENT '音乐ID',

    `sort_order` INT DEFAULT 0 COMMENT '排序',

    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',

    INDEX idx_playlist_id(`playlist_id`),

    INDEX idx_music_id(`music_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='歌单音乐关联表';

-- =========================
-- 收藏表
-- =========================
DROP TABLE IF EXISTS `favorite`;

CREATE TABLE `favorite` (
    `id` BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',

    `user_id` BIGINT NOT NULL COMMENT '用户ID',

    `music_id` BIGINT NOT NULL COMMENT '音乐ID',

    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',

    UNIQUE KEY uk_user_music(`user_id`, `music_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='收藏表';

-- =========================
-- 播放历史表
-- =========================
DROP TABLE IF EXISTS `play_history`;

CREATE TABLE `play_history` (
    `id` BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',

    `user_id` BIGINT NOT NULL COMMENT '用户ID',

    `music_id` BIGINT NOT NULL COMMENT '音乐ID',

    `play_duration` INT DEFAULT 0 COMMENT '播放到第几秒',

    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '播放时间',

    INDEX idx_user_time(`user_id`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='播放历史表';

-- =========================
-- 音乐分类表
-- =========================
DROP TABLE IF EXISTS `music_category`;

CREATE TABLE `music_category` (
    `id` BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '分类ID',

    `category_name` VARCHAR(50) NOT NULL COMMENT '分类名称',

    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='音乐分类表';

-- =========================
-- 音乐分类关联表
-- =========================
DROP TABLE IF EXISTS `music_category_relation`;

CREATE TABLE `music_category_relation` (
    `id` BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',

    `music_id` BIGINT NOT NULL COMMENT '音乐ID',

    `category_id` BIGINT NOT NULL COMMENT '分类ID',

    INDEX idx_music_id(`music_id`),

    INDEX idx_category_id(`category_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='音乐分类关联表';

-- =========================
-- 评论表
-- =========================
DROP TABLE IF EXISTS `comment`;

CREATE TABLE `comment` (
    `id` BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '评论ID',

    `user_id` BIGINT NOT NULL COMMENT '用户ID',

    `music_id` BIGINT NOT NULL COMMENT '音乐ID',

    `content` VARCHAR(1000) NOT NULL COMMENT '评论内容',

    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',

    INDEX idx_music_id(`music_id`),

    INDEX idx_user_id(`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='评论表';

-- =========================
-- 上传记录表
-- =========================
DROP TABLE IF EXISTS `upload_record`;

CREATE TABLE `upload_record` (
    `id` BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '上传记录ID',

    `user_id` BIGINT COMMENT '上传用户ID',

    `file_name` VARCHAR(255) COMMENT '文件名称',

    `file_url` VARCHAR(255) COMMENT '文件URL',

    `file_size` BIGINT COMMENT '文件大小(byte)',

    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='上传记录表';

SET FOREIGN_KEY_CHECKS = 1;