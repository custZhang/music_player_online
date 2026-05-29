const API_BASE = '/api/music';

const audioPlayer = document.getElementById('audioPlayer');
const musicListEl = document.getElementById('musicList');
const playerBar = document.getElementById('playerBar');
const currentSong = document.getElementById('currentSong');
const playBtn = document.getElementById('playBtn');
const progressBar = document.getElementById('progressBar');
const currentTimeEl = document.getElementById('currentTime');
const durationEl = document.getElementById('duration');
const uploadStatus = document.getElementById('uploadStatus');

const uploadModal = document.getElementById('uploadModal');
const uploadBtn = document.getElementById('uploadBtn');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelBtn = document.getElementById('cancelBtn');
const musicFileSelect = document.getElementById('musicFileSelect');
const musicFileInput = document.getElementById('musicFileInput');
const musicFileName = document.getElementById('musicFileName');
const coverUpload = document.getElementById('coverUpload');
const coverFileInput = document.getElementById('coverFileInput');
const coverPreview = document.getElementById('coverPreview');
const coverPlaceholderText = document.getElementById('coverPlaceholderText');
const songNameInput = document.getElementById('songNameInput');
const artistNameInput = document.getElementById('artistNameInput');
const confirmUploadBtn = document.getElementById('confirmUploadBtn');
const lyricFileSelect = document.getElementById('lyricFileSelect');
const lyricFileInput = document.getElementById('lyricFileInput');
const lyricFileName = document.getElementById('lyricFileName');


const editModal = document.getElementById('editModal');
const closeEditBtn = document.getElementById('closeEditBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const editSongNameInput = document.getElementById('editSongNameInput');
const editArtistNameInput = document.getElementById('editArtistNameInput');
const confirmEditBtn = document.getElementById('confirmEditBtn');
const modeBtn = document.getElementById('modeBtn');
const editCoverUpload = document.getElementById('editCoverUpload');
const editCoverFileInput = document.getElementById('editCoverFileInput');
const editCoverPreview = document.getElementById('editCoverPreview');
const editCoverPlaceholder = document.getElementById('editCoverPlaceholder');
const editLyricInput = document.getElementById('editLyricInput');

const PLAY_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><polygon points="6,3 20,12 6,21"/></svg>';
const PAUSE_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><rect x="6" y="3" width="4" height="18" rx="1"/><rect x="14" y="3" width="4" height="18" rx="1"/></svg>';
const WAIT_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';

const ORDER_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M3 7h14v2H3zm0 5h14v2H3zm0 5h14v2H3z"/></svg>';
const SHUFFLE_SVG = '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor"><path d="M14 3l4 4-4 4"/><path d="M14 11l4 4-4 4"/><path d="M2 7h10v2H2z"/><path d="M2 15h10v-2H2z"/></svg>';
const REPEAT1_SVG = '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor"><path d="M3 9c0-3.3 2.7-6 6-6h2v2H9C6.8 5 5 6.8 5 9v2H3V9z"/><path d="M17 11v2c0 3.3-2.7 6-6 6H9v-2h2c2.2 0 4-1.8 4-4v-2h2z"/><path d="M8 8h4v4H8z"/><text x="10" y="13" font-size="8" text-anchor="middle" fill="#121212">1</text></svg>';
const ORDER_TITLE = ['顺序播放', '随机播放', '单曲循环'];

let musicList = [];
let currentMusicId = null;
let isSeeking = false;
let selectedMusicFile = null;
let selectedCoverFile = null;
let selectedLyricFile = null;
let playMode = 0; // 0=order, 1=shuffle, 2=repeat_one

function updateProgressBar(pct) {
    var green = '#1db954';
    var gray = '#555';
    progressBar.style.background = 'linear-gradient(to right, ' + green + ' 0%, ' + green + ' ' + pct + '%, ' + gray + ' ' + pct + '%, ' + gray + ' 100%)';
    progressBar.style.setProperty('--progress-pct', pct + '%');
}

function openEditModal(id) {
    const music = musicList.find(m => m.id === id);
    if (!music) return;
    editSongNameInput.value = music.musicName || '';
    editArtistNameInput.value = music.artistName || '';
    editLyricInput.value = '';
    selectedEditCover = null;
    editCoverPreview.hidden = true;
    editCoverPlaceholder.textContent = '点击更换';
    editCoverFileInput.value = '';
    editModal.dataset.editId = id;
    editModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function closeEditModal() {
    editModal.classList.add('hidden');
    document.body.style.overflow = '';
    selectedEditCover = null;
}

editCoverUpload.addEventListener('click', function () {
    editCoverFileInput.click();
});

editCoverFileInput.addEventListener('change', function () {
    const file = this.files[0];
    if (!file) return;
    selectedEditCover = file;
    const reader = new FileReader();
    reader.onload = function (e) {
        editCoverPreview.src = e.target.result;
        editCoverPreview.hidden = false;
        editCoverPlaceholder.textContent = '';
    };
    reader.readAsDataURL(file);
});

function deleteMusic(id) {
    if (!confirm('确定要删除这首歌曲吗？')) return;
    fetch(API_BASE + '/' + id, { method: 'DELETE' })
        .then(r => r.json())
        .then(res => {
            if (res.success) {
                uploadStatus.textContent = '删除成功';
                uploadStatus.className = 'active success';
                fetchMusicList();
            } else {
                uploadStatus.textContent = '删除失败: ' + (res.message || '未知错误');
                uploadStatus.className = 'active error';
            }
        })
        .catch(() => {
            uploadStatus.textContent = '删除失败: 无法连接服务器';
            uploadStatus.className = 'active error';
        });
    setTimeout(() => { uploadStatus.className = ''; }, 3000);
}

function escapeHtml(text) {
    const d = document.createElement('div');
    d.textContent = text;
    return d.innerHTML;
}

function formatTime(seconds) {
    if (!seconds || isNaN(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
}

function renderMusicList() {
    if (!musicListEl) return;
    if (musicList.length === 0) {
        musicListEl.innerHTML = '<div class="empty-state">暂无歌曲</div>';
        return;
    }
    musicListEl.innerHTML = musicList.map(function (m, i) {
        var dur = m.duration ? formatTime(m.duration) : '';
        var detail = (m.artistName || '') + (dur ? ' · ' + dur : '');
        return '<div class="music-item" data-id="' + m.id + '">'
            + '<span class="index">' + (i + 1) + '</span>'
            + '<div class="info">'
            + '<div class="name">' + escapeHtml(m.musicName || '未知歌曲') + '</div>'
            + '<div class="detail">' + escapeHtml(detail || '未知歌手') + '</div>'
            + '</div>'
            + '<span class="file-size">' + (m.fileSize ? (m.fileSize / 1048576).toFixed(1) + 'MB' : '') + '</span>'
            + '<button class="menu-btn" data-id="' + m.id + '">···</button>'
            + '<div class="menu-dropdown">'
            + '<div class="menu-item" data-action="edit">编辑</div>'
            + '<div class="menu-item danger" data-action="delete">删除</div>'
            + '</div>'
            + '</div>';
    }).join('');

    musicListEl.querySelectorAll('.music-item').forEach(function (el) {
        el.addEventListener('click', function (e) {
            if (e.target.closest('.menu-btn') || e.target.closest('.menu-dropdown')) return;
            var id = parseInt(this.dataset.id);
            playMusic(id);
        });
    });

    musicListEl.querySelectorAll('.menu-btn').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var dropdown = this.nextElementSibling;
            var show = dropdown.classList.contains('show');
            closeAllDropdowns();
            if (!show) dropdown.classList.add('show');
        });
    });

    musicListEl.querySelectorAll('.menu-dropdown .menu-item').forEach(function (item) {
        item.addEventListener('click', function (e) {
            e.stopPropagation();
            var id = parseInt(this.closest('.music-item').dataset.id);
            var action = this.dataset.action;
            closeAllDropdowns();
            if (action === 'edit') openEditModal(id);
            else if (action === 'delete') deleteMusic(id);
        });
    });
}

function closeAllDropdowns() {
    document.querySelectorAll('.menu-dropdown.show').forEach(function (d) {
        d.classList.remove('show');
    });
}

document.addEventListener('click', function () {
    closeAllDropdowns();
});

function fetchMusicList() {
    fetch(API_BASE + '/list')
        .then(r => r.json())
        .then(res => {
            if (res.success) {
                musicList = res.data || [];
                renderMusicList();
            }
        })
        .catch(() => {});
}

const coverImage = document.getElementById('coverImage');
const coverPlaceholder = document.getElementById('coverPlaceholder');
const playerInfo = document.getElementById('playerInfo');

function playMusic(id) {
    const music = musicList.find(m => m.id === id);
    if (!music) return;

    currentMusicId = id;
    currentSong.textContent = music.musicName || '未知歌曲';
    playerBar.classList.remove('hidden');
    renderMusicList();

    var prev = musicListEl.querySelector('.music-item.active');
    if (prev) prev.classList.remove('active');
    var activeItem = musicListEl.querySelector('.music-item[data-id="' + id + '"]');
    if (activeItem) activeItem.classList.add('active');

    coverImage.hidden = true;
    coverPlaceholder.style.background = '#333';

    fetch(API_BASE + '/play/' + id)
        .then(r => r.json())
        .then(res => {
            if (res.success && res.url) {
                audioPlayer.src = res.url;
                audioPlayer.play().then(function () {
                    playBtn.innerHTML = PAUSE_SVG;
                }).catch(function () {
                    playBtn.innerHTML = PLAY_SVG;
                });
                if (res.coverUrl) {
                    coverImage.src = res.coverUrl;
                    coverImage.hidden = false;
                    coverPlaceholder.style.background = 'none';
                }
            } else {
                playBtn.innerHTML = PLAY_SVG;
            }
        })
        .catch(function () {
            playBtn.innerHTML = PLAY_SVG;
        });
}

function openModal() {
    uploadModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    uploadModal.classList.add('hidden');
    document.body.style.overflow = '';
    resetModal();
}

function resetModal() {
    selectedMusicFile = null;
    selectedCoverFile = null;
    selectedLyricFile = null;
    musicFileInput.value = '';
    coverFileInput.value = '';
    lyricFileInput.value = '';
    songNameInput.value = '';
    artistNameInput.value = '';
    musicFileName.textContent = '点击选择音频文件';
    lyricFileName.textContent = '点击选择歌词文件';
    coverPreview.hidden = true;
    coverPlaceholderText.hidden = false;
}

uploadBtn.addEventListener('click', openModal);
closeModalBtn.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);
uploadModal.addEventListener('click', function (e) {
    if (e.target === uploadModal) closeModal();
});

musicFileSelect.addEventListener('click', function () {
    musicFileInput.click();
});

musicFileInput.addEventListener('change', function () {
    const file = this.files[0];
    if (!file) return;
    selectedMusicFile = file;
    musicFileName.textContent = file.name;
    if (!songNameInput.value) {
        const name = file.name;
        const dot = name.lastIndexOf('.');
        songNameInput.value = dot > 0 ? name.substring(0, dot) : name;
    }
});

coverUpload.addEventListener('click', function () {
    coverFileInput.click();
});

lyricFileSelect.addEventListener('click', function () {
    lyricFileInput.click();
});

lyricFileInput.addEventListener('change', function () {
    const file = this.files[0];
    if (!file) return;
    selectedLyricFile = file;
    lyricFileName.textContent = file.name;
});

coverFileInput.addEventListener('change', function () {
    const file = this.files[0];
    if (!file) return;
    selectedCoverFile = file;
    const reader = new FileReader();
    reader.onload = function (e) {
        coverPreview.src = e.target.result;
        coverPreview.hidden = false;
        coverPlaceholderText.hidden = true;
    };
    reader.readAsDataURL(file);
});

confirmUploadBtn.addEventListener('click', function () {
    const file = selectedMusicFile;
    const cover = selectedCoverFile;
    const name = songNameInput.value.trim();
    const artist = artistNameInput.value.trim();

    if (!file) {
        uploadStatus.textContent = '请选择音乐文件';
        uploadStatus.className = 'active error';
        setTimeout(() => { uploadStatus.className = ''; }, 3000);
        return;
    }
    if (!name) {
        uploadStatus.textContent = '请输入歌曲名';
        uploadStatus.className = 'active error';
        setTimeout(() => { uploadStatus.className = ''; }, 3000);
        return;
    }

    uploadStatus.textContent = '上传中...';
    uploadStatus.className = 'active loading';
    closeModal();

    const formData = new FormData();
    formData.append('file', file);
    if (cover) formData.append('cover', cover);
    if (selectedLyricFile) formData.append('lyric', selectedLyricFile);
    if (name) formData.append('musicName', name);
    if (artist) formData.append('artistName', artist);

    fetch(API_BASE + '/upload', {
        method: 'POST',
        body: formData
    })
        .then(r => r.json())
        .then(res => {
            if (res.success) {
                uploadStatus.textContent = '上传成功';
                uploadStatus.className = 'active success';
                fetchMusicList();
            } else {
                uploadStatus.textContent = '上传失败: ' + (res.message || '未知错误');
                uploadStatus.className = 'active error';
            }
        })
        .catch(() => {
            uploadStatus.textContent = '上传失败: 无法连接服务器';
            uploadStatus.className = 'active error';
        });

    setTimeout(() => {
        uploadStatus.className = '';
    }, 4000);
});

playBtn.addEventListener('click', function () {
    if (audioPlayer.paused) {
        audioPlayer.play().catch(() => {});
        playBtn.innerHTML = PAUSE_SVG;
    } else {
        audioPlayer.pause();
        playBtn.innerHTML = PLAY_SVG;
    }
});

const MODE_SVGS = [ORDER_SVG, SHUFFLE_SVG, REPEAT1_SVG];

function updateModeBtn() {
    modeBtn.innerHTML = MODE_SVGS[playMode];
    modeBtn.title = ORDER_TITLE[playMode];
    modeBtn.classList.toggle('active', playMode !== 0);
}

modeBtn.addEventListener('click', function () {
    playMode = (playMode + 1) % 3;
    updateModeBtn();
});

updateModeBtn();

audioPlayer.addEventListener('timeupdate', function () {
    if (isSeeking) return;
    const pct = (audioPlayer.currentTime / audioPlayer.duration) * 100 || 0;
    progressBar.value = pct;
    updateProgressBar(pct);
    currentTimeEl.textContent = formatTime(audioPlayer.currentTime);
});

audioPlayer.addEventListener('loadedmetadata', function () {
    durationEl.textContent = formatTime(audioPlayer.duration);
});

audioPlayer.addEventListener('ended', function () {
    progressBar.value = 0;
    updateProgressBar(0);
    currentTimeEl.textContent = '0:00';
    if (musicList.length === 0) {
        playBtn.innerHTML = PLAY_SVG;
        return;
    }
    if (playMode === 2) {
        playMusic(currentMusicId);
    } else if (playMode === 1) {
        let nextId;
        do {
            nextId = musicList[Math.floor(Math.random() * musicList.length)].id;
        } while (musicList.length > 1 && nextId === currentMusicId);
        playMusic(nextId);
    } else {
        const idx = musicList.findIndex(m => m.id === currentMusicId);
        if (idx >= 0 && idx < musicList.length - 1) {
            playMusic(musicList[idx + 1].id);
        } else {
            playBtn.innerHTML = PLAY_SVG;
        }
    }
});

audioPlayer.addEventListener('waiting', function () {
    playBtn.innerHTML = WAIT_SVG;
});

audioPlayer.addEventListener('canplay', function () {
    if (!audioPlayer.paused) {
        playBtn.innerHTML = PAUSE_SVG;
    }
});

progressBar.addEventListener('input', function () {
    isSeeking = true;
    const pct = parseFloat(this.value);
    updateProgressBar(pct);
    currentTimeEl.textContent = formatTime((pct / 100) * audioPlayer.duration);
});

progressBar.addEventListener('change', function () {
    const pct = parseFloat(this.value) / 100;
    audioPlayer.currentTime = pct * audioPlayer.duration;
    isSeeking = false;
});

closeEditBtn.addEventListener('click', closeEditModal);
cancelEditBtn.addEventListener('click', closeEditModal);
editModal.addEventListener('click', function (e) {
    if (e.target === editModal) closeEditModal();
});

confirmEditBtn.addEventListener('click', function () {
    const id = parseInt(editModal.dataset.editId);
    const name = editSongNameInput.value.trim();
    const artist = editArtistNameInput.value.trim();
    if (!name) {
        uploadStatus.textContent = '歌曲名不能为空';
        uploadStatus.className = 'active error';
        return;
    }
    closeEditModal();
    uploadStatus.textContent = '保存中...';
    uploadStatus.className = 'active loading';

    const formData = new FormData();
    formData.append('musicName', name);
    formData.append('artistName', artist);
    if (selectedEditCover) {
        formData.append('cover', selectedEditCover);
    }
    const lyricText = editLyricInput.value.trim();
    if (lyricText) {
        formData.append('lyricContent', lyricText);
    }

    fetch(API_BASE + '/' + id, {
        method: 'PUT',
        body: formData
    })
        .then(r => r.json())
        .then(res => {
            if (res.success) {
                uploadStatus.textContent = '修改成功';
                uploadStatus.className = 'active success';
                fetchMusicList();
            } else {
                uploadStatus.textContent = '修改失败: ' + (res.message || '未知错误');
                uploadStatus.className = 'active error';
            }
        })
        .catch(() => {
            uploadStatus.textContent = '修改失败: 无法连接服务器';
            uploadStatus.className = 'active error';
        });
    setTimeout(() => { uploadStatus.className = ''; }, 3000);
});

fetchMusicList();
