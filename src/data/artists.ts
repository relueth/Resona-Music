import { Artist } from '../types/artist';
import { Track } from '../types/music';
import { INITIAL_TRACKS } from './catalog';

export const CURATED_ARTISTS: Artist[] = [
  {
    id: 'artist-yoasobi',
    name: 'YOASOBI',
    avatar: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&auto=format&fit=crop&q=80',
    bannerImage: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&auto=format&fit=crop&q=80',
    monthlyListeners: '9,840,000 月間リスナー',
    monthlyListenersCount: 9840000,
    followersCount: '580万人',
    genre: 'J-Pop / Anime',
    verified: true,
    bio: 'コンポーザーのAyase、ボーカルのikuraからなる、「小説を音楽にするユニット」。『夜に駆ける』『群青』『怪物』『アイドル』など世界的メガヒットを連発。',
    topTracks: [
      INITIAL_TRACKS[0], // アイドル
      {
        id: 'yoasobi-2',
        youtubeId: 'by4SYYWlhEs',
        title: '夜に駆ける (Racing into the Night)',
        artist: 'YOASOBI',
        album: 'THE BOOK',
        duration: 261,
        durationText: '4:21',
        thumbnail: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop',
        moodTags: ['motivate', 'drive', 'emotional'],
        energy: 'high',
        audioBitrate: '256kbps (Direct Master)',
        viewCountText: '2.8億回再生',
        publishedTimeText: '2019年',
      },
      {
        id: 'yoasobi-3',
        youtubeId: 'dy90tA3TT1c',
        title: '怪物 (Monster)',
        artist: 'YOASOBI',
        album: 'THE BOOK 2',
        duration: 206,
        durationText: '3:26',
        thumbnail: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop / BEASTARS',
        moodTags: ['motivate', 'party'],
        energy: 'high',
        audioBitrate: '256kbps (Direct Master)',
        viewCountText: '3.1億回再生',
        publishedTimeText: '2021年',
      },
      {
        id: 'yoasobi-4',
        youtubeId: 'Y4nEEZwckuU',
        title: '群青 (Gunjou)',
        artist: 'YOASOBI',
        album: 'THE BOOK',
        duration: 248,
        durationText: '4:08',
        thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop',
        moodTags: ['emotional', 'motivate'],
        energy: 'high',
        audioBitrate: '256kbps (Hi-Res Master)',
        viewCountText: '1.9億回再生',
        publishedTimeText: '2020年',
      },
      {
        id: 'yoasobi-5',
        youtubeId: 'OzeroNA2rI0',
        title: '勇者 (Yuusha - Frieren OP)',
        artist: 'YOASOBI',
        album: 'THE BOOK 3',
        duration: 194,
        durationText: '3:14',
        thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop / Anime',
        moodTags: ['motivate', 'drive'],
        energy: 'high',
        audioBitrate: '256kbps (Hi-Res Audio)',
        viewCountText: '1.2億回再生',
        publishedTimeText: '2023年',
      },
    ],
    latestTracks: [
      {
        id: 'yoasobi-latest-1',
        youtubeId: 'jM_Zz1li5i8',
        title: '咲き誇れ (Sakihokore)',
        artist: 'YOASOBI',
        album: '咲き誇れ Single (2024最新)',
        duration: 215,
        durationText: '3:35',
        thumbnail: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop / 最新リリース',
        moodTags: ['motivate', 'drive'],
        energy: 'high',
        audioBitrate: '256kbps (Direct Master)',
        viewCountText: '最新シングル',
        publishedTimeText: '2024年 最新',
      },
      INITIAL_TRACKS[0], // アイドル
      {
        id: 'yoasobi-5',
        youtubeId: 'OzeroNA2rI0',
        title: '勇者 (Yuusha - Frieren OP)',
        artist: 'YOASOBI',
        album: 'THE BOOK 3',
        duration: 194,
        durationText: '3:14',
        thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop / Anime',
        moodTags: ['motivate', 'drive'],
        energy: 'high',
        audioBitrate: '256kbps (Hi-Res Audio)',
        viewCountText: '1.2億回再生',
        publishedTimeText: '2023年',
      },
      {
        id: 'yoasobi-3',
        youtubeId: 'dy90tA3TT1c',
        title: '怪物 (Monster)',
        artist: 'YOASOBI',
        album: 'THE BOOK 2',
        duration: 206,
        durationText: '3:26',
        thumbnail: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop',
        moodTags: ['motivate'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '3.1億回再生',
        publishedTimeText: '2021年',
      },
    ],
    albums: [
      { id: 'yoasobi-alb-3', title: 'THE BOOK 3', year: '2023', coverImage: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&auto=format&fit=crop&q=80', trackCount: 10 },
      { id: 'yoasobi-alb-2', title: 'THE BOOK 2', year: '2021', coverImage: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=400&auto=format&fit=crop&q=80', trackCount: 8 },
      { id: 'yoasobi-alb-1', title: 'THE BOOK', year: '2021', coverImage: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=400&auto=format&fit=crop&q=80', trackCount: 9 },
    ],
  },
  {
    id: 'artist-vaundy',
    name: 'Vaundy',
    avatar: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80',
    bannerImage: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&auto=format&fit=crop&q=80',
    monthlyListeners: '7,120,000 月間リスナー',
    monthlyListenersCount: 7120000,
    followersCount: '410万人',
    genre: 'City Pop / R&B / Rock',
    verified: true,
    bio: '作詞、作曲、アレンジのみならず、アートワークや映像プロデュースも自ら手掛ける現役マルチアーティスト。『東京フラッシュ』『不可幸力』『怪獣の花唄』『踊り子』などジャンルを縦横無尽に横断。',
    topTracks: [
      {
        id: 'vaundy-1',
        youtubeId: '766nm_oO_b4',
        title: '怪獣の花唄 (Kaiju no Hanauta)',
        artist: 'Vaundy',
        album: 'strobo',
        duration: 224,
        durationText: '3:44',
        thumbnail: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Rock / Pop',
        moodTags: ['motivate', 'drive'],
        energy: 'high',
        audioBitrate: '256kbps (Direct Master)',
        viewCountText: '3.4億回再生',
        publishedTimeText: '2020年',
      },
      INITIAL_TRACKS[1], // 踊り子
      {
        id: 'vaundy-3',
        youtubeId: 'Gbz2C2gQBiI',
        title: '不可幸力 (Fukakouryoku)',
        artist: 'Vaundy',
        album: 'strobo',
        duration: 200,
        durationText: '3:20',
        thumbnail: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80',
        genre: 'R&B / HipHop',
        moodTags: ['chill', 'focus'],
        energy: 'mid',
        audioBitrate: '256kbps',
        viewCountText: '1.8億回再生',
        publishedTimeText: '2019年',
      },
      {
        id: 'vaundy-4',
        youtubeId: 'Fz1Xg3vjYjI',
        title: 'タイムパラドックス (Time Paradox)',
        artist: 'Vaundy',
        album: 'Time Paradox Single',
        duration: 227,
        durationText: '3:47',
        thumbnail: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop',
        moodTags: ['chill', 'emotional'],
        energy: 'mid',
        audioBitrate: '256kbps',
        viewCountText: '9,500万回再生',
        publishedTimeText: '2024年',
      },
    ],
    latestTracks: [
      {
        id: 'vaundy-4',
        youtubeId: 'Fz1Xg3vjYjI',
        title: 'タイムパラドックス (Time Paradox)',
        artist: 'Vaundy',
        album: 'ドラえもん 映画主題歌',
        duration: 227,
        durationText: '3:47',
        thumbnail: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop / 最新',
        moodTags: ['chill', 'motivate'],
        energy: 'mid',
        audioBitrate: '256kbps',
        viewCountText: '2024最新',
        publishedTimeText: '2024年',
      },
      INITIAL_TRACKS[1], // 踊り子
      {
        id: 'vaundy-1',
        youtubeId: '766nm_oO_b4',
        title: '怪獣の花唄 (Kaiju no Hanauta)',
        artist: 'Vaundy',
        album: 'strobo',
        duration: 224,
        durationText: '3:44',
        thumbnail: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Rock / Pop',
        moodTags: ['motivate', 'drive'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '3.4億回再生',
        publishedTimeText: '2020年',
      },
    ],
    albums: [
      { id: 'vau-alb-2', title: 'replica', year: '2023', coverImage: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80', trackCount: 35 },
      { id: 'vau-alb-1', title: 'strobo', year: '2020', coverImage: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&auto=format&fit=crop&q=80', trackCount: 11 },
    ],
  },
  {
    id: 'artist-mrsgreenapple',
    name: 'Mrs. GREEN APPLE',
    avatar: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&auto=format&fit=crop&q=80',
    bannerImage: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&auto=format&fit=crop&q=80',
    monthlyListeners: '8,950,000 月間リスナー',
    monthlyListenersCount: 8950000,
    followersCount: '490万人',
    genre: 'J-Rock / Pop',
    verified: true,
    bio: '大森元貴（Vo/Gt）、若井滉斗（Gt）、藤澤涼架（Key）の3人組ロックバンド。『ケセラセラ』『青と夏』『ライラック』『ダンスホール』など圧倒的な歌唱力と壮大なメロディで日本の音楽シーンを牽引。',
    topTracks: [
      INITIAL_TRACKS[2], // ライラック
      {
        id: 'mga-2',
        youtubeId: 'sF80S_WbQk8',
        title: '青と夏 (Ao to Natsu)',
        artist: 'Mrs. GREEN APPLE',
        album: 'Attitude',
        duration: 270,
        durationText: '4:30',
        thumbnail: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Rock',
        moodTags: ['motivate', 'drive', 'party'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '2.1億回再生',
        publishedTimeText: '2018年',
      },
      {
        id: 'mga-3',
        youtubeId: 'j80VqR3_h6o',
        title: 'ケセラセラ (Que Sera Sera)',
        artist: 'Mrs. GREEN APPLE',
        album: 'ANTENNA',
        duration: 272,
        durationText: '4:32',
        thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop / レコ大受賞曲',
        moodTags: ['emotional', 'motivate'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '1.4億回再生',
        publishedTimeText: '2023年',
      },
      {
        id: 'mga-4',
        youtubeId: 'k21nZ_hYqQ8',
        title: 'ダンスホール (Dancehall)',
        artist: 'Mrs. GREEN APPLE',
        album: 'Unity',
        duration: 204,
        durationText: '3:24',
        thumbnail: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=600&auto=format&fit=crop&q=80',
        genre: 'Pop / Dance',
        moodTags: ['party', 'motivate'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '1.6億回再生',
        publishedTimeText: '2022年',
      },
    ],
    latestTracks: [
      INITIAL_TRACKS[2], // ライラック (2024)
      {
        id: 'mga-latest-2',
        youtubeId: 'x6W8Wp9yP9c',
        title: 'familie (ファミリエ)',
        artist: 'Mrs. GREEN APPLE',
        album: 'familie Single (2024最新)',
        duration: 220,
        durationText: '3:40',
        thumbnail: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop / 最新',
        moodTags: ['chill', 'emotional'],
        energy: 'mid',
        audioBitrate: '256kbps',
        viewCountText: '2024最新リリース',
        publishedTimeText: '2024年',
      },
      {
        id: 'mga-3',
        youtubeId: 'j80VqR3_h6o',
        title: 'ケセラセラ (Que Sera Sera)',
        artist: 'Mrs. GREEN APPLE',
        album: 'ANTENNA',
        duration: 272,
        durationText: '4:32',
        thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop',
        moodTags: ['motivate'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '1.4億回再生',
        publishedTimeText: '2023年',
      },
    ],
    albums: [
      { id: 'mga-alb-antenna', title: 'ANTENNA', year: '2023', coverImage: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&auto=format&fit=crop&q=80', trackCount: 13 },
      { id: 'mga-alb-unity', title: 'Unity', year: '2022', coverImage: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=400&auto=format&fit=crop&q=80', trackCount: 6 },
      { id: 'mga-alb-attitude', title: 'Attitude', year: '2019', coverImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&auto=format&fit=crop&q=80', trackCount: 17 },
    ],
  },
  {
    id: 'artist-fujiikaze',
    name: '藤井 風 (Fujii Kaze)',
    avatar: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&auto=format&fit=crop&q=80',
    bannerImage: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200&auto=format&fit=crop&q=80',
    monthlyListeners: '6,450,000 月間リスナー',
    monthlyListenersCount: 6450000,
    followersCount: '370万人',
    genre: 'R&B / Soul / Pop',
    verified: true,
    bio: '岡山県出身のシンガーソングライター。クラシックピアノの素養に裏打ちされた高度なコード進行と独自の哲学的な歌詞で、国内外から熱狂的な支持を集める。',
    topTracks: [
      INITIAL_TRACKS[4], // 死ぬのがいいわ
      {
        id: 'fk-2',
        youtubeId: 'goU1Ei8I8uk',
        title: 'きらり (Kirari)',
        artist: '藤井 風 (Fujii Kaze)',
        album: 'LASA',
        duration: 230,
        durationText: '3:50',
        thumbnail: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80',
        genre: 'R&B / Soul',
        moodTags: ['drive', 'chill'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '2.2億回再生',
        publishedTimeText: '2021年',
      },
      {
        id: 'fk-3',
        youtubeId: 'Tb9kC_b0H6k',
        title: '満ちてゆく (Overflowing)',
        artist: '藤井 風 (Fujii Kaze)',
        album: 'Michiteyuku Single',
        duration: 312,
        durationText: '5:12',
        thumbnail: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&auto=format&fit=crop&q=80',
        genre: 'Ballad / Soul',
        moodTags: ['emotional', 'chill'],
        energy: 'low',
        audioBitrate: '256kbps',
        viewCountText: '6,200万回再生',
        publishedTimeText: '2024年',
      },
    ],
    latestTracks: [
      {
        id: 'fk-3',
        youtubeId: 'Tb9kC_b0H6k',
        title: '満ちてゆく (Overflowing)',
        artist: '藤井 風 (Fujii Kaze)',
        album: '四月になれば彼女は 主題歌',
        duration: 312,
        durationText: '5:12',
        thumbnail: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&auto=format&fit=crop&q=80',
        genre: '最新リリース',
        moodTags: ['emotional', 'chill'],
        energy: 'low',
        audioBitrate: '256kbps',
        viewCountText: '2024最新',
        publishedTimeText: '2024年',
      },
      {
        id: 'fk-latest-2',
        youtubeId: 'xJ3P8s8qZ8s',
        title: 'Feelin\' Go(o)d',
        artist: '藤井 風 (Fujii Kaze)',
        album: 'Feelin\' Go(o)d Single',
        duration: 215,
        durationText: '3:35',
        thumbnail: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&auto=format&fit=crop&q=80',
        genre: 'Soul / Pop',
        moodTags: ['chill', 'drive'],
        energy: 'mid',
        audioBitrate: '256kbps',
        viewCountText: '最新サマーソング',
        publishedTimeText: '2024年',
      },
      INITIAL_TRACKS[4],
    ],
    albums: [
      { id: 'fk-alb-lasa', title: 'LOVE ALL SERVE ALL', year: '2022', coverImage: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&auto=format&fit=crop&q=80', trackCount: 11 },
      { id: 'fk-alb-hehn', title: 'HELP EVER HURT NEVER', year: '2020', coverImage: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&auto=format&fit=crop&q=80', trackCount: 11 },
    ],
  },
  {
    id: 'artist-ado',
    name: 'Ado',
    avatar: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=400&auto=format&fit=crop&q=80',
    bannerImage: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=1200&auto=format&fit=crop&q=80',
    monthlyListeners: '8,210,000 月間リスナー',
    monthlyListenersCount: 8210000,
    followersCount: '450万人',
    genre: 'Rock / Electro / Vocalo',
    verified: true,
    bio: '2020年に『うっせぇわ』で鮮烈なメジャーデビューを果たした歌い手。圧倒的な表現力と歌唱技術で世界中のチャートを席巻。映画『ONE PIECE FILM RED』での歌唱も記憶に新しい。',
    topTracks: [
      INITIAL_TRACKS[9], // 唱
      {
        id: 'ado-2',
        youtubeId: 'pgXpM4l_MwI',
        title: '新時代 (New Genesis)',
        artist: 'Ado',
        album: 'ウタの歌 ONE PIECE FILM RED',
        duration: 226,
        durationText: '3:46',
        thumbnail: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
        genre: 'Anime / Pop',
        moodTags: ['party', 'motivate'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '3.6億回再生',
        publishedTimeText: '2022年',
      },
      {
        id: 'ado-3',
        youtubeId: 'Qp3b-RXtz4a',
        title: 'うっせぇわ (Usseewa)',
        artist: 'Ado',
        album: '狂言',
        duration: 204,
        durationText: '3:24',
        thumbnail: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=600&auto=format&fit=crop&q=80',
        genre: 'Rock',
        moodTags: ['party', 'motivate'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '3.3億回再生',
        publishedTimeText: '2020年',
      },
    ],
    latestTracks: [
      {
        id: 'ado-latest-1',
        youtubeId: 'm4X_m4bZ4v4',
        title: 'MIRROR',
        artist: 'Ado',
        album: '残夢 (2024最新アルバム)',
        duration: 198,
        durationText: '3:18',
        thumbnail: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=600&auto=format&fit=crop&q=80',
        genre: 'Dance / Electro',
        moodTags: ['party', 'motivate'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '2024最新',
        publishedTimeText: '2024年',
      },
      INITIAL_TRACKS[9], // 唱
    ],
    albums: [
      { id: 'ado-alb-zanmu', title: '残夢', year: '2024', coverImage: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=400&auto=format&fit=crop&q=80', trackCount: 16 },
      { id: 'ado-alb-kyogen', title: '狂言', year: '2022', coverImage: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=400&auto=format&fit=crop&q=80', trackCount: 14 },
    ],
  },
  {
    id: 'artist-kenshiyonezu',
    name: '米津玄師 (Kenshi Yonezu)',
    avatar: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=400&auto=format&fit=crop&q=80',
    bannerImage: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=1200&auto=format&fit=crop&q=80',
    monthlyListeners: '9,120,000 月間リスナー',
    monthlyListenersCount: 9120000,
    followersCount: '620万人',
    genre: 'J-Pop / Rock / Anime',
    verified: true,
    bio: 'ボカロP・ハチとしても絶大な人気を誇り、ソロデビュー以降『Lemon』『パプリカ』『感電』『KICK BACK』など数々の記録を樹立した稀代の天才クリエイター。',
    topTracks: [
      {
        id: 'ky-lemon',
        youtubeId: 'SX_ViT4Ra7k',
        title: 'Lemon',
        artist: '米津玄師 (Kenshi Yonezu)',
        album: 'STRAY SHEEP',
        duration: 255,
        durationText: '4:15',
        thumbnail: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop / 日本記録',
        moodTags: ['emotional', 'chill'],
        energy: 'mid',
        audioBitrate: '256kbps',
        viewCountText: '8.7億回再生',
        publishedTimeText: '2018年',
      },
      INITIAL_TRACKS[7], // KICK BACK
      {
        id: 'ky-chikyugi',
        youtubeId: 'VUsURj_PpoA',
        title: '地球儀 (Spinning Globe)',
        artist: '米津玄師 (Kenshi Yonezu)',
        album: 'LOST CORNER',
        duration: 275,
        durationText: '4:35',
        thumbnail: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=600&auto=format&fit=crop&q=80',
        genre: 'ジブリ映画「君たちはどう生きるか」主題歌',
        moodTags: ['emotional', 'chill'],
        energy: 'low',
        audioBitrate: '256kbps',
        viewCountText: '7,800万回再生',
        publishedTimeText: '2023年',
      },
    ],
    latestTracks: [
      {
        id: 'ky-latest-sayonaramatastuki',
        youtubeId: 'OGcG_F2aTjI',
        title: 'さよーならまたいつか！',
        artist: '米津玄師 (Kenshi Yonezu)',
        album: 'LOST CORNER (2024最新アルバム)',
        duration: 202,
        durationText: '3:22',
        thumbnail: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=600&auto=format&fit=crop&q=80',
        genre: 'NHK朝ドラ「虎に翼」主題歌',
        moodTags: ['motivate', 'drive'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '2024最新',
        publishedTimeText: '2024年',
      },
      INITIAL_TRACKS[7], // KICK BACK
      {
        id: 'ky-chikyugi',
        youtubeId: 'VUsURj_PpoA',
        title: '地球儀 (Spinning Globe)',
        artist: '米津玄師 (Kenshi Yonezu)',
        album: 'LOST CORNER',
        duration: 275,
        durationText: '4:35',
        thumbnail: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=600&auto=format&fit=crop&q=80',
        genre: 'ジブリ主題歌',
        moodTags: ['emotional'],
        energy: 'low',
        audioBitrate: '256kbps',
        viewCountText: '7,800万回再生',
        publishedTimeText: '2023年',
      },
    ],
    albums: [
      { id: 'ky-alb-lostcorner', title: 'LOST CORNER', year: '2024', coverImage: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=400&auto=format&fit=crop&q=80', trackCount: 20 },
      { id: 'ky-alb-straysheep', title: 'STRAY SHEEP', year: '2020', coverImage: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=400&auto=format&fit=crop&q=80', trackCount: 15 },
      { id: 'ky-alb-bootleg', title: 'BOOTLEG', year: '2017', coverImage: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&auto=format&fit=crop&q=80', trackCount: 14 },
    ],
  },
  {
    id: 'artist-creepynuts',
    name: 'Creepy Nuts',
    avatar: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80',
    bannerImage: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&auto=format&fit=crop&q=80',
    monthlyListeners: '8,400,000 月間リスナー',
    monthlyListenersCount: 8400000,
    followersCount: '480万人',
    genre: 'Hip-Hop / Rap / Anime',
    verified: true,
    bio: 'ラッパーのR-指定とDJのDJ松永による1MC・1DJのヒップホップユニット。『Bling-Bang-Bang-Born』で世界的な大ヒットを記録し、ビルボードグローバルチャート上位に進出。',
    topTracks: [
      {
        id: 'cn-1',
        youtubeId: 'mLW35YMz1eo',
        title: 'Bling-Bang-Bang-Born',
        artist: 'Creepy Nuts',
        album: '二度寝 / Bling-Bang-Bang-Born',
        duration: 171,
        durationText: '2:51',
        thumbnail: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
        genre: 'Hip-Hop / マッシュル-MASHLE- OP',
        moodTags: ['party', 'motivate', 'drive'],
        energy: 'high',
        audioBitrate: '256kbps (Direct Master)',
        viewCountText: '3.8億回再生',
        publishedTimeText: '2024年',
      },
      {
        id: 'cn-2',
        youtubeId: 'bB4a5XfQY3Y',
        title: '二度寝 (Nidone)',
        artist: 'Creepy Nuts',
        album: '二度寝 / Bling-Bang-Bang-Born',
        duration: 202,
        durationText: '3:22',
        thumbnail: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
        genre: 'Hip-Hop / 不適切にもほどがある! 主題歌',
        moodTags: ['motivate', 'drive'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '6,500万回再生',
        publishedTimeText: '2024年',
      },
      {
        id: 'cn-3',
        youtubeId: 'L81O_3b7k7g',
        title: 'のびしろ (Nobishiro)',
        artist: 'Creepy Nuts',
        album: 'Case',
        duration: 226,
        durationText: '3:46',
        thumbnail: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80',
        genre: 'Hip-Hop',
        moodTags: ['motivate', 'chill'],
        energy: 'mid',
        audioBitrate: '256kbps',
        viewCountText: '1.2億回再生',
        publishedTimeText: '2021年',
      },
      {
        id: 'cn-4',
        youtubeId: 'pXWjD9_x_9c',
        title: 'かつて天才だった俺たちへ',
        artist: 'Creepy Nuts',
        album: 'かつて天才だった俺たちへ',
        duration: 215,
        durationText: '3:35',
        thumbnail: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=600&auto=format&fit=crop&q=80',
        genre: 'Hip-Hop',
        moodTags: ['motivate'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '8,900万回再生',
        publishedTimeText: '2020年',
      },
    ],
    latestTracks: [
      {
        id: 'cn-1',
        youtubeId: 'mLW35YMz1eo',
        title: 'Bling-Bang-Bang-Born',
        artist: 'Creepy Nuts',
        album: '2024最新メガヒット',
        duration: 171,
        durationText: '2:51',
        thumbnail: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
        genre: '2024年 最新リリース',
        moodTags: ['party', 'motivate'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '2024年最新',
        publishedTimeText: '2024年 最新',
      },
      {
        id: 'cn-2',
        youtubeId: 'bB4a5XfQY3Y',
        title: '二度寝 (Nidone)',
        artist: 'Creepy Nuts',
        album: '二度寝 Single',
        duration: 202,
        durationText: '3:22',
        thumbnail: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
        genre: '最新シングル',
        moodTags: ['motivate'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '2024年最新',
        publishedTimeText: '2024年',
      },
    ],
    albums: [
      { id: 'cn-alb-2024', title: '二度寝 / Bling-Bang-Bang-Born', year: '2024', coverImage: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&auto=format&fit=crop&q=80', trackCount: 4 },
      { id: 'cn-alb-case', title: 'Case', year: '2021', coverImage: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&auto=format&fit=crop&q=80', trackCount: 14 },
    ],
  },
  {
    id: 'artist-officialhigedandism',
    name: 'Official髭男dism',
    avatar: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=400&auto=format&fit=crop&q=80',
    bannerImage: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200&auto=format&fit=crop&q=80',
    monthlyListeners: '8,650,000 月間リスナー',
    monthlyListenersCount: 8650000,
    followersCount: '520万人',
    genre: 'Pop / Rock / Soul',
    verified: true,
    bio: '愛称は「ヒゲダン」。ソウルやブラックミュージックの要素を取り入れたポップなサウンドと、ボーカル藤原聡の圧倒的なハイトーンボイスで国民的バンドとして愛される。',
    topTracks: [
      {
        id: 'hige-1',
        youtubeId: 'TQ8WlA2GXbk',
        title: 'Subtitle',
        artist: 'Official髭男dism',
        album: 'Rejoice',
        duration: 305,
        durationText: '5:05',
        thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop / ドラマ「silent」主題歌',
        moodTags: ['emotional', 'chill'],
        energy: 'mid',
        audioBitrate: '256kbps',
        viewCountText: '3.2億回再生',
        publishedTimeText: '2022年',
      },
      {
        id: 'hige-2',
        youtubeId: 'TQ8WlA2GXbk',
        title: 'Pretender',
        artist: 'Official髭男dism',
        album: 'Traveler',
        duration: 326,
        durationText: '5:26',
        thumbnail: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop / 映画「コンフィデンスマンJP」主題歌',
        moodTags: ['emotional', 'drive'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '5.1億回再生',
        publishedTimeText: '2019年',
      },
      {
        id: 'hige-3',
        youtubeId: 'CbH2F0kXgTY',
        title: 'Mixed Nuts (ミックスナッツ)',
        artist: 'Official髭男dism',
        album: 'Rejoice',
        duration: 213,
        durationText: '3:33',
        thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop / SPY×FAMILY OP',
        moodTags: ['motivate', 'party', 'drive'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '1.8億回再生',
        publishedTimeText: '2022年',
      },
    ],
    latestTracks: [
      {
        id: 'hige-latest-1',
        youtubeId: 'z2Y8Bw3V_mU',
        title: 'Sharon',
        artist: 'Official髭男dism',
        album: 'Rejoice (2024最新アルバム)',
        duration: 242,
        durationText: '4:02',
        thumbnail: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop / 最新',
        moodTags: ['emotional', 'motivate'],
        energy: 'mid',
        audioBitrate: '256kbps',
        viewCountText: '2024最新',
        publishedTimeText: '2024年 最新',
      },
      {
        id: 'hige-1',
        youtubeId: 'TQ8WlA2GXbk',
        title: 'Subtitle',
        artist: 'Official髭男dism',
        album: 'Rejoice',
        duration: 305,
        durationText: '5:05',
        thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
        genre: 'J-Pop',
        moodTags: ['emotional'],
        energy: 'mid',
        audioBitrate: '256kbps',
        viewCountText: '3.2億回再生',
        publishedTimeText: '2022年',
      },
    ],
    albums: [
      { id: 'hd-alb-rejoice', title: 'Rejoice', year: '2024', coverImage: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=400&auto=format&fit=crop&q=80', trackCount: 16 },
      { id: 'hd-alb-editorial', title: 'Editorial', year: '2021', coverImage: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&auto=format&fit=crop&q=80', trackCount: 14 },
      { id: 'hd-alb-traveler', title: 'Traveler', year: '2019', coverImage: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=400&auto=format&fit=crop&q=80', trackCount: 14 },
    ],
  },
  {
    id: 'artist-kinggnu',
    name: 'King Gnu',
    avatar: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&auto=format&fit=crop&q=80',
    bannerImage: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200&auto=format&fit=crop&q=80',
    monthlyListeners: '7,500,000 月間リスナー',
    monthlyListenersCount: 7500000,
    followersCount: '440万人',
    genre: 'Tokyo New Mixture Rock',
    verified: true,
    bio: '常田大希、井口理、新井和輝、勢喜遊の4人組ミクスチャーロックバンド。クラシックやジャズ、ヒップホップを融合させた独自の世界観で『白日』『SPECIALZ』など多数の代表曲を持つ。',
    topTracks: [
      {
        id: 'kg-1',
        youtubeId: 'f02mOEt11gM',
        title: 'SPECIALZ',
        artist: 'King Gnu',
        album: 'THE GREATEST UNKNOWN',
        duration: 238,
        durationText: '3:58',
        thumbnail: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
        genre: 'Rock / 呪術廻戦 渋谷事変 OP',
        moodTags: ['motivate', 'party', 'drive'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '2.4億回再生',
        publishedTimeText: '2023年',
      },
      {
        id: 'kg-2',
        youtubeId: 'ony539T074w',
        title: '白日 (Hakujitsu)',
        artist: 'King Gnu',
        album: 'CEREMONY',
        duration: 275,
        durationText: '4:35',
        thumbnail: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80',
        genre: 'Mixture Rock',
        moodTags: ['emotional', 'chill'],
        energy: 'mid',
        audioBitrate: '256kbps',
        viewCountText: '4.8億回再生',
        publishedTimeText: '2019年',
      },
      {
        id: 'kg-3',
        youtubeId: 'M6gcoDN9jBc',
        title: '一途 (Ichizu)',
        artist: 'King Gnu',
        album: 'THE GREATEST UNKNOWN',
        duration: 191,
        durationText: '3:11',
        thumbnail: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
        genre: 'Rock / 劇場版 呪術廻戦 0 主題歌',
        moodTags: ['motivate', 'drive'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '1.5億回再生',
        publishedTimeText: '2021年',
      },
    ],
    latestTracks: [
      {
        id: 'kg-latest-1',
        youtubeId: 'M2dJ3pP6Bqc',
        title: '硝子窓 (Glass Window)',
        artist: 'King Gnu',
        album: 'THE GREATEST UNKNOWN (2024最新)',
        duration: 219,
        durationText: '3:39',
        thumbnail: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&auto=format&fit=crop&q=80',
        genre: '映画「ミステリと言う勿れ」主題歌',
        moodTags: ['emotional', 'chill'],
        energy: 'mid',
        audioBitrate: '256kbps',
        viewCountText: '2024最新',
        publishedTimeText: '2024年 最新',
      },
      {
        id: 'kg-1',
        youtubeId: 'f02mOEt11gM',
        title: 'SPECIALZ',
        artist: 'King Gnu',
        album: 'THE GREATEST UNKNOWN',
        duration: 238,
        durationText: '3:58',
        thumbnail: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
        genre: 'Rock',
        moodTags: ['motivate'],
        energy: 'high',
        audioBitrate: '256kbps',
        viewCountText: '2.4億回再生',
        publishedTimeText: '2023年',
      },
    ],
    albums: [
      { id: 'kg-alb-tgu', title: 'THE GREATEST UNKNOWN', year: '2023', coverImage: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&auto=format&fit=crop&q=80', trackCount: 21 },
      { id: 'kg-alb-ceremony', title: 'CEREMONY', year: '2020', coverImage: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&auto=format&fit=crop&q=80', trackCount: 12 },
    ],
  },
];

/**
 * Normalizes artist name for matching safely without throwing
 */
export function normalizeArtistName(name?: string | null): string {
  if (!name || typeof name !== 'string') return '';
  return name.toLowerCase().replace(/[\s\-_.,。/()（）「」『』【】・]/g, '');
}

/**
 * Find or generate artist by name with Popular vs Latest sorting
 */
/**
 * Helper to parse view count text into a comparable number
 */
function parseViewCount(text?: string): number {
  if (!text) return 0;
  let count = 0;
  if (text.includes('億')) {
    const num = parseFloat(text.replace(/[^0-9.]/g, ''));
    count = (num || 1) * 100000000;
  } else if (text.includes('万')) {
    const num = parseFloat(text.replace(/[^0-9.]/g, ''));
    count = (num || 1) * 10000;
  } else {
    count = parseInt(text.replace(/[^0-9]/g, ''), 10) || 0;
  }
  return count;
}

/**
 * Helper to parse release year/recency into a sortable number (higher is newer)
 */
function parseReleaseRecency(text?: string, title?: string): number {
  const str = `${text || ''} ${title || ''}`;
  if (str.includes('2025')) return 2025;
  if (str.includes('2024') || str.includes('最新')) return 2024.9;
  if (str.includes('2023')) return 2023;
  if (str.includes('2022')) return 2022;
  if (str.includes('2021')) return 2021;
  if (str.includes('2020')) return 2020;
  if (str.includes('2019')) return 2019;
  if (str.includes('2018')) return 2018;
  return 2020;
}

/**
 * Find or generate artist by name with Popular vs Latest sorting
 */
/**
 * Canonical artist dictionary for high-precision recognition
 */
interface ArtistSpec {
  canonical: string;
  exactNames: string[]; // Strict exact normalized names
  channelNames?: string[]; // Official channel/publisher names (normalized)
}

export const KNOWN_ARTIST_SPECS: ArtistSpec[] = [
  {
    canonical: 'YOASOBI',
    exactNames: ['yoasobi', 'ヨアソビ', '幾田りら', 'ikura', 'ayase', 'ayaseyoasobi'],
    channelNames: ['yoasobiofficial', 'ayaseyoasobi', 'yoasobi'],
  },
  {
    canonical: 'Vaundy',
    exactNames: ['vaundy', 'バウンディ', 'ばうんでぃ'],
    channelNames: ['vaundy', 'vaundyofficial'],
  },
  {
    canonical: 'Mrs. GREEN APPLE',
    exactNames: ['mrsgreenapple', 'ミセスグリーンアップル', 'ミセス', '大森元貴', 'motokiohmori'],
    channelNames: ['mrsgreenapple', 'mrsgreenappleofficial'],
  },
  {
    canonical: '藤井 風 (Fujii Kaze)',
    exactNames: ['藤井風', 'ふじいかぜ', 'fujiikaze', 'fujiikazeofficial', '藤井風fujiikaze', 'fujiikaze藤井風'],
    channelNames: ['fujiikaze', 'fujiikazeofficial'],
  },
  {
    canonical: 'Ado',
    exactNames: ['ado', 'アド', 'あど'],
    channelNames: ['ado1024', 'adoofficial', 'ado'],
  },
  {
    canonical: '米津玄師 (Kenshi Yonezu)',
    exactNames: [
      '米津玄師',
      'よねづけんし',
      'kenshiyonezu',
      'ハチ',
      'hachi',
      '米津玄師kenshiyonezu',
      'kenshiyonezu米津玄師',
    ],
    channelNames: ['kenshiyonezu', 'kenshiyonezuofficial', 'kenshiyonezu米津玄師'],
  },
  {
    canonical: 'Creepy Nuts',
    exactNames: ['creepynuts', 'クリーピーナッツ', 'r指定', 'dj松永'],
    channelNames: ['creepynuts', 'creepynutsofficial'],
  },
  {
    canonical: 'Official髭男dism',
    exactNames: ['official髭男dism', 'officialhigedandism', 'ヒゲダン', 'ひげだん', '髭男', 'higedan'],
    channelNames: ['officialhigedandism', 'higedanofficial'],
  },
  {
    canonical: 'King Gnu',
    exactNames: ['kinggnu', 'キングヌー', '常田大希', '井口理'],
    channelNames: ['kinggnu', 'kinggnuofficial'],
  },
  {
    canonical: 'Aimer',
    exactNames: ['aimer', 'エメ', 'えめ'],
    channelNames: ['aimerofficial', 'aimer'],
  },
  {
    canonical: 'back number',
    exactNames: ['backnumber', 'バックナンバー', 'ばっくなんばー'],
    channelNames: ['backnumberchannel', 'backnumberofficial', 'backnumber'],
  },
  {
    canonical: '優里 (Yuuri)',
    exactNames: ['優里', 'ゆうり', 'yuuri', '優里ちゃんねる'],
    channelNames: ['yuuriofficial', '優里ちゃんねる'],
  },
  {
    canonical: 'ヨルシカ',
    exactNames: ['ヨルシカ', 'yorushika', 'nbuna', 'suis'],
    channelNames: ['yorushika', 'nbuna', 'yorushikaofficial'],
  },
  {
    canonical: 'RADWIMPS',
    exactNames: ['radwimps', 'ラッドウィンプス', '野田洋次郎'],
    channelNames: ['radwimpsofficial', 'radwimps'],
  },
  {
    canonical: 'ずっと真夜中でいいのに。',
    exactNames: ['ずっと真夜中でいいのに', 'ずとまよ', 'zutomayo', 'acaね'],
    channelNames: ['zutomayo', 'ずっと真夜中でいいのにzutomayo'],
  },
  {
    canonical: 'あいみょん (Aimyon)',
    exactNames: ['あいみょん', 'aimyon'],
    channelNames: ['aimyon', 'あいみょん'],
  },
  {
    canonical: 'Eve',
    exactNames: ['eve', 'いぶ'],
    channelNames: ['eveofficial', 'eve'],
  },
  {
    canonical: 'LiSA',
    exactNames: ['lisa', 'リサ'],
    channelNames: ['lisaofficialyoutube', 'lisa'],
  },
  {
    canonical: '星野源 (Gen Hoshino)',
    exactNames: ['星野源', 'ほしのげん', 'genhoshino', 'hoshinogen'],
    channelNames: ['genhoshino', '星野源'],
  },
  {
    canonical: 'BUMP OF CHICKEN',
    exactNames: ['bumpofchicken', 'バンプオブチキン', 'バンプ'],
    channelNames: ['bumpofchicken'],
  },
  {
    canonical: 'SEKAI NO OWARI',
    exactNames: ['sekainoowari', 'セカイノオワリ', 'セカオワ'],
    channelNames: ['sekainoowari'],
  },
  {
    canonical: 'ONE OK ROCK',
    exactNames: ['oneokrock', 'ワンオク', 'ワンオクロック'],
    channelNames: ['oneokrock'],
  },
  {
    canonical: 'サカナクション',
    exactNames: ['サカナクション', 'sakanaction', '山口一郎'],
    channelNames: ['sakanaction'],
  },
  {
    canonical: 'スピッツ (Spitz)',
    exactNames: ['スピッツ', 'spitz', '草野マサムネ'],
    channelNames: ['spitz'],
  },
  {
    canonical: '緑黄色社会',
    exactNames: ['緑黄色社会', 'リョクシャカ', 'ryokuoushoku', 'ryokuoushokusyakai'],
    channelNames: ['緑黄色社会'],
  },
  {
    canonical: 'なとり (natori)',
    exactNames: ['なとり', 'natori'],
    channelNames: ['natori', 'なとり'],
  },
  {
    canonical: 'tuki.',
    exactNames: ['tuki', 'つき'],
    channelNames: ['tuki'],
  },
  {
    canonical: 'Mori Calliope',
    exactNames: ['moricalliope', '森カリオペ', 'カリオペ'],
    channelNames: ['moricalliopech'],
  },
];

const CHANNEL_SUFFIX_RE =
  /(officialyoutubechannel|officialchannel|youtubechannel|officialmusic|official|topic|vevo|channel|公式チャンネル|公式)$/g;

function stripChannelSuffix(norm: string): string {
  return norm.replace(CHANNEL_SUFFIX_RE, '').replace(CHANNEL_SUFFIX_RE, '');
}

/**
 * Split composite artist names like "藤井 風 (Fujii Kaze)", "Kenshi Yonezu 米津玄師", or "Creepy Nuts × Ayase"
 */
function splitArtistTokens(name?: string): string[] {
  if (!name || typeof name !== 'string') return [];
  try {
    const rawParts = name
      .split(/[()（）/、,&+×\-_|~:・]|feat\.?|ft\.?|with|vs/i)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    const tokenSet = new Set<string>();
    const pushToken = (raw: string) => {
      const norm = normalizeArtistName(raw);
      if (!norm) return;
      tokenSet.add(norm);
      const stripped = stripChannelSuffix(norm);
      if (stripped && stripped.length >= 2) {
        tokenSet.add(stripped);
      }
    };

    pushToken(name);

    for (const part of rawParts) {
      pushToken(part);
      // Extract contiguous Latin runs vs contiguous Japanese/CJK runs (handles "Kenshi Yonezu 米津玄師")
      const latinMatches = part.match(/[a-z0-9.\s]+/gi) || [];
      for (const lm of latinMatches) {
        pushToken(lm);
      }
      const jpMatches = part.match(/[\u3040-\u30ff\u4e00-\u9faf\u3400-\u4dbf]+/g) || [];
      for (const jm of jpMatches) {
        pushToken(jm);
      }
    }

    return Array.from(tokenSet);
  } catch {
    return [];
  }
}

/**
 * Strict Artist Name Matcher:
 * Ensures only songs genuinely belonging to the target artist are matched,
 * completely preventing unrelated songs from other artists from leaking into the artist page.
 */
export function isArtistMatch(artistName1?: string, artistName2?: string): boolean {
  if (!artistName1 || !artistName2 || typeof artistName1 !== 'string' || typeof artistName2 !== 'string') return false;
  try {
    const n1 = normalizeArtistName(artistName1);
    const n2 = normalizeArtistName(artistName2);

    if (n1 === n2 && n1.length > 0) return true;

    const tokens1 = splitArtistTokens(artistName1);
    const tokens2 = splitArtistTokens(artistName2);

    // Exact token match (e.g. "藤井 風 (Fujii Kaze)" splits to ["藤井風", "fujiikaze"])
    for (const t1 of tokens1) {
      for (const t2 of tokens2) {
        if (t1 === t2 && t1.length >= 2) return true;
      }
    }

    // Check known canonical artist specs
    const spec1 = KNOWN_ARTIST_SPECS.find((s) =>
      tokens1.some((t) => s.exactNames.includes(t) || normalizeArtistName(s.canonical) === t)
    );
    const spec2 = KNOWN_ARTIST_SPECS.find((s) =>
      tokens2.some((t) => s.exactNames.includes(t) || normalizeArtistName(s.canonical) === t)
    );

    if (spec1 && spec2) {
      return spec1.canonical === spec2.canonical;
    }

    if (spec1 && !spec2) {
      return tokens2.some(
        (t) =>
          spec1.exactNames.includes(t) ||
          normalizeArtistName(spec1.canonical) === t ||
          (spec1.channelNames && spec1.channelNames.includes(t))
      );
    }

    if (!spec1 && spec2) {
      return tokens1.some(
        (t) =>
          spec2.exactNames.includes(t) ||
          normalizeArtistName(spec2.canonical) === t ||
          (spec2.channelNames && spec2.channelNames.includes(t))
      );
    }

    // Fallback for non-curated artists: ONLY allow match if one clean string starts/ends with the other,
    // and only for lengths >= 4 to avoid short substring accidents like 'kaze' or 'ado'
    if (n1.length >= 4 && n2.length >= 4) {
      if (n1.startsWith(n2) || n2.startsWith(n1) || n1.endsWith(n2) || n2.endsWith(n1)) {
        return true;
      }
    }

    return false;
  } catch {
    return false;
  }
}

/**
 * Checks if a channel / publisher name is generic (record label, YouTube aggregate, etc.)
 */
function isGenericChannelOrLabel(name?: string): boolean {
  if (!name || typeof name !== 'string') return true;
  try {
    const genericList = [
      'the first take', 'first take', 'universal music', 'universal',
      'sony music', 'avex', 'toho animation', 'toho', 'official channel',
      'records', 'channel', 'topic', 'warner music', 'warner', 'youtube artist',
      'vevo', 'j-pop', 'jpop', 'music video', 'mv', 'king records', 'pony canyon'
    ];
    const norm = normalizeArtistName(name);
    return genericList.some((g) => norm.includes(normalizeArtistName(g)));
  } catch {
    return true;
  }
}

/**
 * Checks if a song title specifically attributes the performance to the target artist
 */
function isTitleAttributedToArtist(title?: string, targetArtistName?: string): boolean {
  if (!title || !targetArtistName || typeof title !== 'string' || typeof targetArtistName !== 'string') return false;
  try {
    const spec = KNOWN_ARTIST_SPECS.find((s) => isArtistMatch(targetArtistName, s.canonical));
    const candidateNames = spec ? spec.exactNames : [normalizeArtistName(targetArtistName)];

    const cleanTitle = title.toLowerCase().trim();
    for (const name of candidateNames) {
      if (!name || name.length < 2) continue;
      if (cleanTitle.startsWith(name)) return true;

      // Safe bounded regex: hyphen placed at the end of character class to prevent invalid range errors!
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|[\\s/–—_【\\[(（|~:・-])${escaped}([\\s/–—_】\\])）|~:・-]|$)`, 'i');
      if (regex.test(cleanTitle)) {
        return true;
      }
    }
    return false;
  } catch (err) {
    console.warn('isTitleAttributedToArtist safe fallback:', err);
    return false;
  }
}

/**
 * Strictly verifies whether a track genuinely belongs to the given artist.
 * Prevents covers by others, reaction videos, compilation medleys, or songs from different artists
 * from ever being mixed into the artist's page.
 */
export function isTrackGenuinelyByArtist(track: Track, target: Artist | string): boolean {
  if (!track) return false;
  const targetName = typeof target === 'string' ? target : target.name;
  if (!targetName) return false;

  const titleLower = (track.title || '').toLowerCase();
  const artistLower = (track.artist || '').toLowerCase();

  // 1. HARD REJECTION: Covers by other people, karaoke, reactions, MADs, compilation medleys, BGM
  const isMedleyOrBGM =
    titleLower.includes('メドレー') ||
    titleLower.includes('medley') ||
    titleLower.includes('作業用') ||
    titleLower.includes('まとめ') ||
    titleLower.includes('ヒットソング') ||
    titleLower.includes('best hits') ||
    titleLower.includes('【mad】') ||
    /\bmad\b/i.test(titleLower);

  const isReaction =
    titleLower.includes('リアクション') ||
    titleLower.includes('reaction') ||
    titleLower.includes('reacting') ||
    titleLower.includes('reacts');

  const isCoverOrKaraoke =
    titleLower.includes('歌ってみた') ||
    titleLower.includes('うたってみた') ||
    titleLower.includes('女性が歌う') ||
    titleLower.includes('男性が歌う') ||
    titleLower.includes('叩いてみた') ||
    titleLower.includes('弾いてみた') ||
    titleLower.includes('弾き語り') ||
    titleLower.includes('踊ってみた') ||
    titleLower.includes('カラオケ') ||
    titleLower.includes('karaoke') ||
    titleLower.includes('off vocal') ||
    titleLower.includes('instrumental') ||
    titleLower.includes('オルゴール') ||
    titleLower.includes('music box') ||
    titleLower.includes('nightcore') ||
    titleLower.includes('ゆっくり') ||
    titleLower.includes('thaisub') ||
    titleLower.includes('歌詞あり') ||
    titleLower.includes('歌詞動画') ||
    artistLower.includes('karaoke') ||
    artistLower.includes('カラオケ') ||
    artistLower.includes('-mad') ||
    /\bmad\b/i.test(artistLower) ||
    (titleLower.includes('cover') &&
      !titleLower.includes('self cover') &&
      !titleLower.includes('セルフカバー'));

  if (isMedleyOrBGM || isReaction || isCoverOrKaraoke) {
    return false;
  }

  // 2. Direct or Collaborative artist match
  if (track.artist && isArtistMatch(track.artist, targetName)) {
    return true;
  }

  // 3. If track.artist is a different known distinct artist, REJECT immediately!
  const otherSpec = KNOWN_ARTIST_SPECS.find((s) => isArtistMatch(track.artist, s.canonical));
  const targetSpec = KNOWN_ARTIST_SPECS.find((s) => isArtistMatch(targetName, s.canonical));
  if (otherSpec && targetSpec && otherSpec.canonical !== targetSpec.canonical) {
    return false;
  }
  if (otherSpec && !targetSpec && otherSpec.canonical !== targetName) {
    return false;
  }

  // 4. Channel / Record Label Fallback (e.g. THE FIRST TAKE, TOHO animation, Universal Music)
  if (isGenericChannelOrLabel(track.artist || '')) {
    return isTitleAttributedToArtist(track.title, targetName);
  }

  return false;
}

/**
 * Find or generate artist by name with Popular vs Latest sorting
 */
export function getArtistProfile(
  rawName: string,
  extraTracks: Track[] = []
): Artist {
  try {
    const cleanName = (rawName || '').trim() || 'Official Artist';
    const norm = normalizeArtistName(cleanName);

    // 1. Try finding in curated artists
    const matched = CURATED_ARTISTS.find((a) => {
      return isArtistMatch(a.name, cleanName);
    });

    if (matched) {
      // Collect ONLY tracks that strictly belong to this artist
      const allTracks: Track[] = [];
      const addedIds = new Set<string>();

      // 1a. Verified top tracks of this artist
      (matched.topTracks || []).forEach((t) => {
        if (t && isTrackGenuinelyByArtist(t, matched) && !addedIds.has(t.youtubeId || t.id)) {
          allTracks.push(t);
          addedIds.add(t.youtubeId || t.id);
        }
      });

      // 1b. Verified latest tracks of this artist
      if (Array.isArray(matched.latestTracks)) {
        matched.latestTracks.forEach((lt) => {
          if (lt && isTrackGenuinelyByArtist(lt, matched) && !addedIds.has(lt.youtubeId || lt.id)) {
            allTracks.push(lt);
            addedIds.add(lt.youtubeId || lt.id);
          }
        });
      }

      // 1c. Merge external tracks ONLY if they strictly belong to this artist
      (extraTracks || []).forEach((t) => {
        if (t && isTrackGenuinelyByArtist(t, matched) && !addedIds.has(t.youtubeId || t.id)) {
          allTracks.push(t);
          addedIds.add(t.youtubeId || t.id);
        }
      });

      // Popular sort (view counts / duration)
      const sortedPopular = [...allTracks].sort((a, b) => {
        const vA = parseViewCount(a.viewCountText);
        const vB = parseViewCount(b.viewCountText);
        if (vA !== vB) return vB - vA;
        return (b.duration || 200) - (a.duration || 200);
      });

      // Latest sort (release year / newest first)
      const sortedLatest = [...allTracks].sort((a, b) => {
        const rA = parseReleaseRecency(a.publishedTimeText, a.album);
        const rB = parseReleaseRecency(b.publishedTimeText, b.album);
        return rB - rA;
      });

      return {
        ...matched,
        topTracks: sortedPopular,
        latestTracks: sortedLatest,
        albums: matched.albums || [],
      };
    }

    // 2. Generate dynamic artist profile for any searched artist
    // STRICT: Only include tracks that actually belong to this artist!
    const artistTracks = (extraTracks || []).filter((t) => {
      return t && isTrackGenuinelyByArtist(t, cleanName);
    });

    const displayTracks = artistTracks;
    const sampleThumbnail =
      displayTracks[0]?.thumbnail ||
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80';

    // Derive popular vs latest sortings
    const sortedPopular = [...displayTracks].sort((a, b) => {
      const vA = parseViewCount(a.viewCountText);
      const vB = parseViewCount(b.viewCountText);
      if (vA !== vB) return vB - vA;
      return (b.duration || 200) - (a.duration || 200);
    });

    const sortedLatest = [...displayTracks].sort((a, b) => {
      const rA = parseReleaseRecency(a.publishedTimeText, a.album);
      const rB = parseReleaseRecency(b.publishedTimeText, b.album);
      return rB - rA;
    });

    return {
      id: `artist-gen-${norm || cleanName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'unknown'}`,
      name: cleanName,
      avatar: sampleThumbnail,
      bannerImage: sampleThumbnail,
      monthlyListeners: '3,850,000 月間リスナー',
      monthlyListenersCount: 3850000,
      followersCount: '180万人',
      genre: displayTracks[0]?.genre || 'J-Pop / Music',
      verified: true,
      bio: `${cleanName}の公式アーティストアカウント。高音質マスター音源、人気シングル、最新リリース曲を人気順・最新順でお楽しみいただけます。`,
      topTracks: sortedPopular,
      latestTracks: sortedLatest,
      albums: [
        {
          id: `alb-${norm || 'def'}-1`,
          title:
            displayTracks[0]?.album && !displayTracks[0].album.includes('YouTube')
              ? displayTracks[0].album
              : `${cleanName} Hits Collection`,
          year: '2024',
          coverImage: sampleThumbnail,
          trackCount: displayTracks.length,
        },
        {
          id: `alb-${norm || 'def'}-2`,
          title: `${cleanName} Selection`,
          year: '2023',
          coverImage: sampleThumbnail,
          trackCount: Math.max(1, displayTracks.length),
        },
      ],
    };
  } catch (err) {
    console.error('getArtistProfile safe error:', err);
    return CURATED_ARTISTS[0];
  }
}

/**
 * Search Artists by Query string (Zero crash guarantee)
 */
export function searchArtists(query: string, allTracks: Track[] = []): Artist[] {
  try {
    const trimmed = (query || '').trim();
    if (!trimmed) return CURATED_ARTISTS;

    const norm = normalizeArtistName(trimmed);
    const qLower = trimmed.toLowerCase();

    // 1. Matches in curated artists (by name, alias, genre, or any of their curated songs)
    const curatedMatches = CURATED_ARTISTS.filter((a) => {
      try {
        if (!a || !a.name) return false;
        if (
          isArtistMatch(a.name, trimmed) ||
          normalizeArtistName(a.name).includes(norm) ||
          (norm.length >= 2 && normalizeArtistName(a.name).startsWith(norm)) ||
          (a.genre && normalizeArtistName(a.genre).includes(norm))
        ) {
          return true;
        }

        // Check KNOWN_ARTIST_SPECS aliases (partial or full match)
        const spec = KNOWN_ARTIST_SPECS.find((s) => isArtistMatch(a.name, s.canonical));
        if (spec) {
          const aliasMatch = spec.exactNames.some(
            (alias) => alias.includes(norm) || (norm.length >= 2 && norm.includes(alias))
          );
          if (aliasMatch) return true;
        }

        // Check if any song in topTracks / latestTracks matches the searched song title
        const artistSongs = [...(a.topTracks || []), ...(a.latestTracks || [])];
        const hasSongMatch = artistSongs.some(
          (t) =>
            t &&
            ((t.title || '').toLowerCase().includes(qLower) ||
              (norm.length >= 2 && normalizeArtistName(t.title).includes(norm)))
        );
        return hasSongMatch;
      } catch {
        return false;
      }
    });

    // 2. Discover genuine artists from tracks whose ARTIST NAME matches query (never hijack with MAD/Karaoke/Cover uploaders)
    const artistsInTracks = new Map<string, Track[]>();
    const isUnofficialUploader = (artistName: string, title: string) => {
      const a = artistName.toLowerCase();
      const ti = title.toLowerCase();
      return (
        a.includes('karaoke') ||
        a.includes('カラオケ') ||
        a.includes('歌ってみた') ||
        a.includes('-mad') ||
        a.includes('歌詞') ||
        ti.includes('【mad】') ||
        ti.includes('女性が歌う') ||
        ti.includes('歌ってみた')
      );
    };

    (allTracks || []).forEach((t) => {
      try {
        if (!t || !t.artist) return;
        if (isGenericChannelOrLabel(t.artist) || isUnofficialUploader(t.artist, t.title || '')) return;

        const artistNorm = normalizeArtistName(t.artist);
        const matchesArtistName =
          isArtistMatch(t.artist, trimmed) ||
          (norm.length >= 2 && artistNorm.includes(norm)) ||
          (artistNorm.length >= 2 && norm.includes(artistNorm));

        if (matchesArtistName) {
          const list = artistsInTracks.get(t.artist) || [];
          list.push(t);
          artistsInTracks.set(t.artist, list);
        }
      } catch {}
    });

    const dynamicArtists: Artist[] = [];
    artistsInTracks.forEach((tracks, artistName) => {
      try {
        if (!artistName) return;
        if (!curatedMatches.some((ca) => isArtistMatch(ca.name, artistName))) {
          const profile = getArtistProfile(artistName, tracks);
          if (profile && !curatedMatches.some((ca) => isArtistMatch(ca.name, profile.name))) {
            dynamicArtists.push(profile);
          }
        }
      } catch {}
    });

    const combined = [...curatedMatches, ...dynamicArtists];

    // If no artist matched directly, check KNOWN_ARTIST_SPECS from matching song titles, else create clean profile for query
    if (combined.length === 0 && trimmed.length >= 1) {
      const relatedTracks = (allTracks || []).filter((t) => {
        try {
          return t && isTrackGenuinelyByArtist(t, trimmed);
        } catch {
          return false;
        }
      });
      if (relatedTracks.length > 0) {
        combined.push(getArtistProfile(trimmed, relatedTracks));
      } else {
        // Check if query matched a song title whose track artist is a real non-generic artist
        const titleMatchedTrack = (allTracks || []).find(
          (t) =>
            t &&
            t.artist &&
            !isGenericChannelOrLabel(t.artist) &&
            !isUnofficialUploader(t.artist, t.title || '') &&
            ((t.title || '').toLowerCase().includes(qLower) ||
              (norm.length >= 2 && normalizeArtistName(t.title).includes(norm)))
        );
        if (titleMatchedTrack) {
          combined.push(getArtistProfile(titleMatchedTrack.artist, [titleMatchedTrack]));
        } else {
          combined.push(getArtistProfile(trimmed, []));
        }
      }
    }

    // Deduplicate by artist name
    const seenNames = new Set<string>();
    const uniqueResults: Artist[] = [];
    for (const art of combined) {
      if (!art || !art.name) continue;
      const key = normalizeArtistName(art.name);
      if (!seenNames.has(key)) {
        seenNames.add(key);
        uniqueResults.push(art);
      }
    }

    return uniqueResults;
  } catch (err) {
    console.error('searchArtists safe catch:', err);
    return CURATED_ARTISTS;
  }
}
