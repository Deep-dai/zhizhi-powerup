// Match the wallet's rule for each claim, including Star Stickers (3 reviews),
// regular Pokemon (3 legacy reviews or 5 new-rule reviews), and caught Legendaries.
export function requiredStage1Reviews(claim){
  if(!claim||claim.sticker_id>=46)return 0;
  return (claim.word_keys?.length||3)+(claim.evo_word_keys?.length||0);
}
export function stickerRewardState(claim){
  if(claim.redeemed_entry_id)return 'redeemed';
  return claim.upgraded_at&&(claim.sticker_id>=46||(claim.reviews?.length||0)>=requiredStage1Reviews(claim))?'eligible':'pending';
}
export function eligibleStickers(snapshot){
  return [...(snapshot?.claims||[]),...(snapshot?.pokemon_claims||[])].filter(claim=>stickerRewardState(claim)==='eligible');
}
