package com.musicplayer.repository;

import com.musicplayer.entity.Music;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MusicRepository extends JpaRepository<Music, Long> {
    List<Music> findByStatusOrderByCreateTimeDesc(Byte status);
}
