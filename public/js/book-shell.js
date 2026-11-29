// Book authors supply a heading and one section per page; the reader owns its controls.
export function mountBook(book){
  const stage=book.parentElement;
  stage.id='stage';
  const display=document.createElement('canvas');
  display.id='display';
  display.setAttribute('aria-hidden','true');
  stage.before(display);
  const reader=document.createElement('div');
  reader.className='reader';
  reader.setAttribute('aria-live','polite');
  reader.append(stage.querySelector('h1'),book);
  stage.append(reader);
  const sources=document.createElement('nav');
  sources.id='sources';
  sources.setAttribute('aria-label','Page links and actions');
  stage.append(sources);
  const navigation=document.createElement('nav');
  navigation.id='navigation';
  navigation.setAttribute('aria-label','Book pages');
  for(const [id,label] of [['prev','Previous page'],['next','Next page'],['exit','Exit to the library']]){
    const button=document.createElement('button');
    button.id=id;
    button.setAttribute('aria-label',label);
    navigation.append(button);
  }
  stage.append(navigation);
}
