import {extractRgssFile,type ZipReader} from './archive';
import {CARD_PATH,CARD_HIGH,renderCardSheet} from './card-art';
export {CARD_HIGH};
export async function cardArtFromArchive(archive:Blob,font:Blob,kanji?:Blob){
  const bytes=await extractRgssFile(archive,CARD_PATH);
  return renderCardSheet(new Blob([bytes as Uint8Array<ArrayBuffer>]),font,kanji);
}
export async function cardArtFromBundle(reader:ZipReader,font:Blob,kanji?:Blob){
  const archive=reader.entries.find(e=>e.name==='Game.rgss2a');
  if(!archive)throw Error('카드 원본 archive 없음');
  return cardArtFromArchive(await reader.storedBlob(archive),font,kanji);
}
