class MusicController {
  constructor() {
    this.genres = {
      lofi: "https://play.streamafrica.net/lofiradio",
      chillhop: "http://stream.zeno.fm/fyn8eh3h5f8uv",
      smooth: "https://media-ssl.musicradio.com/SmoothChill",
      chillout: "http://dir.xiph.org/listen/3627456/listen.m3u",
    };

    this.currentGenre = "none";
    this.audio = null;
    this.baseVolume = 0.3;
    this.isPlaying = false;
    this._timerMode = "work";
  }

  setGenre(genre) {
    this.stop();
    this.currentGenre = genre;

    if (genre === "none" || !this.genres[genre]) {
      return;
    }

    this.audio = document.createElement("audio");
    this.audio.preload = "none";
    this.audio.volume = this.baseVolume;
    this.audio.src = this.genres[genre];

    this.audio.addEventListener("error", () => {
      console.warn("Не удалось загрузить поток:", genre);
    });

    this.audio.load();
  }

  play() {
    if (!this.audio || this.currentGenre === "none") {
      return;
    }

    const playPromise = this.audio.play();
    if (playPromise) {
      playPromise
        .then(() => {
          this.isPlaying = true;
        })
        .catch((err) => {
          console.warn("Воспроизведение радио заблокировано или недоступно:", err);
          this.isPlaying = false;
        });
    } else {
      this.isPlaying = true;
    }
  }

  pause() {
    if (!this.audio) {
      return;
    }
    this.audio.pause();
    this.isPlaying = false;
  }

  setVolume(vol) {
    this.baseVolume = Math.max(0, Math.min(1, vol));
    if (this.audio && this._timerMode === "work") {
      this.audio.volume = this.baseVolume;
    }
  }

  applyVolumeForMode(mode) {
    if (!this.audio) {
      return;
    }
    this.audio.volume = mode === "work" ? this.baseVolume : 0.2;
  }

  stop() {
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute("src");
      this.audio.load();
      this.audio = null;
    }
    this.isPlaying = false;
  }

  getGenre() {
    return this.currentGenre;
  }

  syncWithTimer({ isRunning, mode }) {
    if (this.currentGenre === "none") {
      return;
    }

    this._timerMode = mode;
    this.applyVolumeForMode(mode);

    if (mode === "work" && isRunning) {
      this.play();
    } else if (mode === "work") {
      this.pause();
    }
  }
}

const MusicControllerInstance = new MusicController();
const FocusMusicEngine = MusicControllerInstance;
