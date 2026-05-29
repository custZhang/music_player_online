package com.musicplayer.service;

import com.musicplayer.entity.Music;
import com.musicplayer.entity.UploadRecord;
import com.musicplayer.repository.MusicRepository;
import com.musicplayer.repository.UploadRecordRepository;
import io.minio.*;
import io.minio.http.Method;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

@Service
public class MusicService {

    private final MinioClient minioClient;
    private final MusicRepository musicRepository;
    private final UploadRecordRepository uploadRecordRepository;

    @Value("${minio.bucket-name}")
    private String bucketName;

    private final Map<String, String> urlCache = new ConcurrentHashMap<>();

    public MusicService(MinioClient minioClient, MusicRepository musicRepository, UploadRecordRepository uploadRecordRepository) {
        this.minioClient = minioClient;
        this.musicRepository = musicRepository;
        this.uploadRecordRepository = uploadRecordRepository;
    }

    public Music uploadMusic(MultipartFile file, MultipartFile cover, MultipartFile lyric, String musicName, String artistName) throws Exception {
        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null) {
            originalFilename = "unknown";
        }

        int dotIndex = originalFilename.lastIndexOf(".");
        String audioSuffix = (dotIndex > 0) ? originalFilename.substring(dotIndex) : "";

        String name = musicName;
        if (name == null || name.isBlank()) {
            name = (dotIndex > 0) ? originalFilename.substring(0, dotIndex) : originalFilename;
        }

        Music music = new Music();
        music.setMusicName(name);
        music.setArtistName(artistName);
        music.setMusicUrl("");
        music.setFileSize(file.getSize());
        music = musicRepository.save(music);

        Long musicId = music.getId();
        String dir = musicId + "_" + sanitize(name);
        String audioKey = dir + "/audio" + audioSuffix;

        boolean bucketExists = minioClient.bucketExists(
                BucketExistsArgs.builder().bucket(bucketName).build());
        if (!bucketExists) {
            minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucketName).build());
        }

        minioClient.putObject(
                PutObjectArgs.builder()
                        .bucket(bucketName)
                        .object(audioKey)
                        .stream(file.getInputStream(), file.getSize(), -1)
                        .contentType(file.getContentType())
                        .build()
        );

        String coverKey = null;
        if (cover != null && !cover.isEmpty()) {
            String coverName = cover.getOriginalFilename();
            String coverSuffix = "";
            if (coverName != null) {
                int cdot = coverName.lastIndexOf(".");
                if (cdot > 0) {
                    coverSuffix = coverName.substring(cdot);
                }
            }
            coverKey = dir + "/cover" + coverSuffix;
            minioClient.putObject(
                    PutObjectArgs.builder()
                            .bucket(bucketName)
                            .object(coverKey)
                            .stream(cover.getInputStream(), cover.getSize(), -1)
                            .contentType(cover.getContentType())
                            .build()
            );
        }

        String lyricKey = null;
        if (lyric != null && !lyric.isEmpty()) {
            String lyricName = lyric.getOriginalFilename();
            String lyricSuffix = "";
            if (lyricName != null) {
                int ldot = lyricName.lastIndexOf(".");
                if (ldot > 0) {
                    lyricSuffix = lyricName.substring(ldot);
                }
            }
            lyricKey = dir + "/lyric" + lyricSuffix;
            minioClient.putObject(
                    PutObjectArgs.builder()
                            .bucket(bucketName)
                            .object(lyricKey)
                            .stream(lyric.getInputStream(), lyric.getSize(), -1)
                            .contentType(lyric.getContentType())
                            .build()
            );
        }

        music.setMusicUrl(audioKey);
        music.setCoverUrl(coverKey);
        music.setLyricUrl(lyricKey);
        music = musicRepository.save(music);

        UploadRecord record = new UploadRecord();
        record.setFileName(originalFilename);
        record.setFileUrl(audioKey);
        record.setFileSize(file.getSize());
        uploadRecordRepository.save(record);

        return music;
    }

    public List<Music> getMusicList() {
        return musicRepository.findByStatusOrderByCreateTimeDesc((byte) 1);
    }

    public Music getMusic(Long id) {
        return musicRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("音乐不存在"));
    }

    public String getPlayUrl(Long id) throws Exception {
        String cached = urlCache.get(makeKey(id, "play"));
        if (cached != null) return cached;

        Music music = musicRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("音乐不存在"));
        music.setPlayCount(music.getPlayCount() + 1);
        musicRepository.save(music);
        String url = minioClient.getPresignedObjectUrl(
                GetPresignedObjectUrlArgs.builder()
                        .bucket(bucketName)
                        .object(music.getMusicUrl())
                        .method(Method.GET)
                        .expiry(7, TimeUnit.DAYS)
                        .build()
        );
        urlCache.put(makeKey(id, "play"), url);
        return url;
    }

    public String getCoverUrl(Long id) throws Exception {
        String cached = urlCache.get(makeKey(id, "cover"));
        if (cached != null) return cached;

        Music music = musicRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("音乐不存在"));
        if (music.getCoverUrl() == null || music.getCoverUrl().isBlank()) {
            return null;
        }
        String url = minioClient.getPresignedObjectUrl(
                GetPresignedObjectUrlArgs.builder()
                        .bucket(bucketName)
                        .object(music.getCoverUrl())
                        .method(Method.GET)
                        .expiry(7, TimeUnit.DAYS)
                        .build()
        );
        urlCache.put(makeKey(id, "cover"), url);
        return url;
    }

    public String getLyricUrl(Long id) throws Exception {
        String cached = urlCache.get(makeKey(id, "lyric"));
        if (cached != null) return cached;

        Music music = musicRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("音乐不存在"));
        if (music.getLyricUrl() == null || music.getLyricUrl().isBlank()) {
            return null;
        }
        String url = minioClient.getPresignedObjectUrl(
                GetPresignedObjectUrlArgs.builder()
                        .bucket(bucketName)
                        .object(music.getLyricUrl())
                        .method(Method.GET)
                        .expiry(7, TimeUnit.DAYS)
                        .build()
        );
        urlCache.put(makeKey(id, "lyric"), url);
        return url;
    }

    public String getLyricContent(Long id) throws Exception {
        String lyricUrl = getLyricUrl(id);
        if (lyricUrl == null) return null;
        try (var in = new java.net.URL(lyricUrl).openStream()) {
            return new String(in.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
        }
    }

    private String makeKey(Long id, String type) {
        return id + ":" + type;
    }

    public Music updateMusic(Long id, String musicName, String artistName, MultipartFile cover, String lyricContent, Integer lyricOffset) throws Exception {
        Music music = musicRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("音乐不存在"));
        if (musicName != null && !musicName.isBlank()) {
            music.setMusicName(musicName);
        }
        if (artistName != null) {
            music.setArtistName(artistName);
        }
        urlCache.remove(makeKey(id, "play"));
        urlCache.remove(makeKey(id, "cover"));
        urlCache.remove(makeKey(id, "lyric"));

        if (cover != null && !cover.isEmpty()) {
            String coverName = cover.getOriginalFilename();
            String coverSuffix = "";
            if (coverName != null) {
                int cdot = coverName.lastIndexOf(".");
                if (cdot > 0) {
                    coverSuffix = coverName.substring(cdot);
                }
            }
            String dir = id + "_" + sanitize(music.getMusicName());
            String coverKey = dir + "/cover" + coverSuffix;

            String oldCover = music.getCoverUrl();
            if (oldCover != null && !oldCover.isBlank()) {
                try {
                    minioClient.removeObject(
                            RemoveObjectArgs.builder().bucket(bucketName).object(oldCover).build());
                } catch (Exception ignored) {}
            }

            boolean bucketExists = minioClient.bucketExists(
                    BucketExistsArgs.builder().bucket(bucketName).build());
            if (!bucketExists) {
                minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucketName).build());
            }

            minioClient.putObject(
                    PutObjectArgs.builder()
                            .bucket(bucketName)
                            .object(coverKey)
                            .stream(cover.getInputStream(), cover.getSize(), -1)
                            .contentType(cover.getContentType())
                            .build()
            );
            music.setCoverUrl(coverKey);
        }

        if (lyricOffset != null) {
            music.setLyricOffset(lyricOffset);
        }

        if (lyricContent != null && !lyricContent.isBlank()) {
            String dir = id + "_" + sanitize(music.getMusicName());
            String lyricKey = dir + "/lyric.lrc";
            String oldLyric = music.getLyricUrl();
            if (oldLyric != null && !oldLyric.isBlank()) {
                try {
                    minioClient.removeObject(
                            RemoveObjectArgs.builder().bucket(bucketName).object(oldLyric).build());
                } catch (Exception ignored) {}
            }

            boolean bucketExists = minioClient.bucketExists(
                    BucketExistsArgs.builder().bucket(bucketName).build());
            if (!bucketExists) {
                minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucketName).build());
            }

            byte[] bytes = lyricContent.getBytes(java.nio.charset.StandardCharsets.UTF_8);
            try (var is = new java.io.ByteArrayInputStream(bytes)) {
                minioClient.putObject(
                        PutObjectArgs.builder()
                                .bucket(bucketName)
                                .object(lyricKey)
                                .stream(is, bytes.length, -1)
                                .contentType("text/plain; charset=utf-8")
                                .build()
                );
            }
            music.setLyricUrl(lyricKey);
        }

        return musicRepository.save(music);
    }

    public void deleteMusic(Long id) {
        Music music = musicRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("音乐不存在"));
        music.setStatus((byte) 0);
        musicRepository.save(music);
        urlCache.remove(makeKey(id, "play"));
        urlCache.remove(makeKey(id, "cover"));
    }

    private String sanitize(String name) {
        return name.replaceAll("[\\\\/:*?\"<>|]", "_").replace(" ", "_");
    }
}
