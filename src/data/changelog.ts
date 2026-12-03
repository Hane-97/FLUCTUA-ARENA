export type ChangelogTag = '追加' | '強化' | '弱体' | '調整' | '機能';

export interface ChangelogItem {
  tag: ChangelogTag;
  target: string;
  detail: string;
}

export interface ChangelogEntry {
  date: string;
  title: string;
  items: ChangelogItem[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    date: '2026年12月3日',
    title: '新スキル追加 & スキルバランス調整',
    items: [
      {
        tag: '追加',
        target: 'ガーディアンカバー',
        detail:
          '新サポートスキルを追加（コスト13・4Tの間、他味方への単体/ランダム命中攻撃を50%で肩代わり・防御自己計算・回避無効のバフ＋受ける回復20%の別デバフを付与／災厄の共鳴のデバフ数対象・ワールウィンドは削除）。',
      },
      {
        tag: '強化',
        target: '見切りの達人',
        detail: 'コストを 15 → 13 に引き下げ。',
      },
      {
        tag: '調整',
        target: '魔力循環',
        detail:
          '「再生の息吹」「毒血転化」を含むすべての実HP回復で発動対象に拡大し、実回復時のCT-1発動率を確定から50%へ調整（敵撃破時は確定・1ターン1回は維持）。',
      },
    ],
  },
  {
    date: '2026年12月2日',
    title: 'バランス調整 & PWAオフライン対応',
    items: [
      {
        tag: '調整',
        target: 'スタンショック',
        detail:
          '命中時の効果を「確定2T脆弱(+15%)＋相手各スキルそれぞれ40%でCT+1延長（CT0スキルも対象）」に変更。',
      },
      {
        tag: '強化',
        target: '幻惑の星霧',
        detail: '鈍足デバフの持続ターンを2ターンに調整。',
      },
      {
        tag: '調整',
        target: 'メテオストライク',
        detail:
          'コスト23・CT3・基礎威力54（DEF20%無視）＋各命中時に他の生存敵へ50%で20〜40%の破片飛び火（個別DEF20%無視）に刷新。',
      },
      {
        tag: '弱体',
        target: '枯渇の呪霧',
        detail:
          'コスト16・CT3・阻害基礎値100（1行動1回・現在HP100%上限）＋小ダメージ（基礎威力18・MAG反映50%）に調整。',
      },
      {
        tag: '強化',
        target: '毒血転化',
        detail: 'コスト16・毒ダメージ無効化＆40%回復転換に調整。',
      },
      {
        tag: '強化',
        target: 'ヒーリングウェーブ',
        detail: '全体回復量を「効果値52＋MAG×0.85」に上方調整。',
      },
      {
        tag: '機能',
        target: 'PWA・UI対応',
        detail:
          'オフライン起動対応（PWA）、株価チャート風アプリアイコン適用、上部ステータスバー透過防止、タイトル画面の更新履歴機能を追加。',
      },
    ],
  },
  {
    date: '2026年12月1日',
    title: '新スキル4種 & 2vs2チーム戦アップデート',
    items: [
      {
        tag: '追加',
        target: '新スキル4種',
        detail:
          '「ヒーリングウェーブ」「戦陣の鼓舞」「枯渇の呪霧」「毒血転化」を追加。',
      },
      {
        tag: '追加',
        target: '2 vs 2 チーム戦モード',
        detail:
          '4人対戦時に2チーム制を選択可能に。味方への単体バフ・回復やチーム連携AIを追加。',
      },
      {
        tag: '追加',
        target: '新ビルド軸 & 奥義',
        detail:
          '非ATK/MAG参照スキル、複合変換パッシブ、要チャージ奥義（オーバードライブ／エターナルノヴァ／クロノリセット）、パンドラルーレット等を追加。',
      },
    ],
  },
];
