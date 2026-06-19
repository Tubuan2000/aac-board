// 初期ボード（先生がここを書き換えても、画面で編集してもOK）
// このファイルは「最初の状態」。実際の保存先は端末の localStorage。
window.DEFAULT_BOARD = {
  version: 1,
  title: "はなそうボード",
  settings: { rate: 1, pitch: 1, columns: 4, sentenceMode: false, voiceURI: "" },
  categories: [
    {
      id: "basic", name: "きほん", cards: [
        { id: "b1", label: "はい",     emoji: "⭕️", say: "はい",             color: "#d8f3dc" },
        { id: "b2", label: "いいえ",   emoji: "❌", say: "いいえ",           color: "#ffccd5" },
        { id: "b3", label: "わかった", emoji: "👍", say: "わかった",         color: "#caf0f8" },
        { id: "b4", label: "わからない", emoji: "❓", say: "わからない",     color: "#fff3b0" },
        { id: "b5", label: "おねがい", emoji: "🙏", say: "おねがいします",   color: "#e2c2ff" },
        { id: "b6", label: "ありがとう", emoji: "💗", say: "ありがとう",     color: "#ffd6e0" },
        { id: "b7", label: "たすけて", emoji: "🆘", say: "たすけてください", color: "#ffb3a7" },
        { id: "b8", label: "まって",   emoji: "✋", say: "ちょっと まって",   color: "#ffe5b4" }
      ]
    },
    {
      id: "feel", name: "きもち", cards: [
        { id: "f1", label: "うれしい", emoji: "😊", say: "うれしい",   color: "#fff3b0" },
        { id: "f2", label: "かなしい", emoji: "😢", say: "かなしい",   color: "#bde0fe" },
        { id: "f3", label: "おこってる", emoji: "😠", say: "おこってる", color: "#ffb3a7" },
        { id: "f4", label: "こわい",   emoji: "😨", say: "こわい",     color: "#cdb4db" },
        { id: "f5", label: "つかれた", emoji: "😮‍💨", say: "つかれた", color: "#e9ecef" },
        { id: "f6", label: "いたい",   emoji: "🤕", say: "いたい",     color: "#ffccd5" }
      ]
    },
    {
      id: "need", name: "やりたい", cards: [
        { id: "n1", label: "トイレ",   emoji: "🚽", say: "トイレに いきたいです", color: "#caf0f8" },
        { id: "n2", label: "のみたい", emoji: "🥤", say: "おみずを のみたいです", color: "#bde0fe" },
        { id: "n3", label: "たべたい", emoji: "🍙", say: "ごはんを たべたいです", color: "#ffe5b4" },
        { id: "n4", label: "やすみたい", emoji: "🛌", say: "やすみたいです",     color: "#d8e2dc" },
        { id: "n5", label: "あそびたい", emoji: "⚽️", say: "あそびたいです",     color: "#d8f3dc" },
        { id: "n6", label: "おわり",   emoji: "🏁", say: "おわりにします",       color: "#e9ecef" }
      ]
    },
    {
      id: "food", name: "たべもの", cards: [
        { id: "fd1", label: "りんご", emoji: "🍎", say: "りんご", color: "#ffccd5" },
        { id: "fd2", label: "パン",   emoji: "🍞", say: "パン",   color: "#ffe5b4" },
        { id: "fd3", label: "ぎゅうにゅう", emoji: "🥛", say: "ぎゅうにゅう", color: "#e9ecef" },
        { id: "fd4", label: "おかし", emoji: "🍪", say: "おかし", color: "#ffd6a5" }
      ]
    }
  ]
};
