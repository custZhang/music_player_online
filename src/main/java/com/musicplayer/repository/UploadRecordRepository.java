package com.musicplayer.repository;

import com.musicplayer.entity.UploadRecord;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UploadRecordRepository extends JpaRepository<UploadRecord, Long> {
}
