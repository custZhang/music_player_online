package com.musicplayer.controller;

import com.musicplayer.entity.Music;
import com.musicplayer.service.MusicService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/music")
public class MusicController {

    private final MusicService musicService;

    public MusicController(MusicService musicService) {
        this.musicService = musicService;
    }

    @PostMapping("/upload")
    public ResponseEntity<Map<String, Object>> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "cover", required = false) MultipartFile cover,
            @RequestParam(value = "lyric", required = false) MultipartFile lyric,
            @RequestParam(value = "musicName", required = false) String musicName,
            @RequestParam(value = "artistName", required = false) String artistName) {
        try {
            Music music = musicService.uploadMusic(file, cover, lyric, musicName, artistName);
            return ResponseEntity.ok(Map.of("success", true, "data", music));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", e.getMessage()));
        }
    }

    @GetMapping("/list")
    public ResponseEntity<Map<String, Object>> list() {
        List<Music> list = musicService.getMusicList();
        return ResponseEntity.ok(Map.of("success", true, "data", list));
    }

    @GetMapping("/play/{id}")
    public ResponseEntity<Map<String, Object>> play(@PathVariable Long id) {
        try {
            String url = musicService.getPlayUrl(id);
            String coverUrl = musicService.getCoverUrl(id);
            Music music = musicService.getMusic(id);
            Map<String, Object> result = new HashMap<>();
            result.put("success", true);
            result.put("url", url);
            result.put("coverUrl", coverUrl);
            result.put("lyricOffset", music.getLyricOffset());
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", e.getMessage()));
        }
    }

    @GetMapping("/lyric/{id}")
    public ResponseEntity<Map<String, Object>> lyric(@PathVariable Long id) {
        try {
            String content = musicService.getLyricContent(id);
            Map<String, Object> result = new HashMap<>();
            result.put("success", true);
            result.put("content", content);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> update(
            @PathVariable Long id,
            @RequestParam("musicName") String musicName,
            @RequestParam("artistName") String artistName,
            @RequestParam(value = "cover", required = false) MultipartFile cover,
            @RequestParam(value = "lyricContent", required = false) String lyricContent,
            @RequestParam(value = "lyricOffset", required = false) Integer lyricOffset) {
        try {
            Music music = musicService.updateMusic(id, musicName, artistName, cover, lyricContent, lyricOffset);
            return ResponseEntity.ok(Map.of("success", true, "data", music));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> delete(@PathVariable Long id) {
        try {
            musicService.deleteMusic(id);
            return ResponseEntity.ok(Map.of("success", true));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", e.getMessage()));
        }
    }
}
