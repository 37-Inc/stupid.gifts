import type {PublicCatalogProduct} from '../../lib/catalog/types.ts';
import type {RetailerNote} from '../../workers/site/retailer-notes.ts';
import type {CatalogPhoto,PhotoIndex} from '../lib/photo-shard.ts';
import {SHOW_PRIORITY_COUNT} from '../lib/show-lineup.ts';
import type {CatalogCard} from '../lib/card-shard.ts';
import type {GiftGuideDefinition} from '../../lib/gift-guide-definitions.ts';
import {privacyPolicySections,privacyPolicyIntro,privacyPolicyUpdated} from '../../lib/privacy-policy.ts';
import {PUBLIC_CONTACT_EMAIL} from '../../lib/site.ts';
import {ProductCard} from '../components/ProductCard.tsx';
import {ShareGift} from '../components/ShareGift.tsx';
import {GiftBackLink} from '../components/GiftBackLink.tsx';
import {GiftName} from '../components/GiftName.tsx';
import {episodes} from '../lib/howies-picks.ts';
import {CatalogPhotos,CatalogImage,CatalogDescription,CatalogDisclosure} from '../components/CatalogPhotos.tsx';
import {Search} from '../components/Search.tsx';
import {CatalogFeed} from '../components/CatalogFeed.tsx';
import {RandomSelection} from '../components/RandomSelection.tsx';
import {ShowLineup} from '../components/ShowLineup.tsx';
import {StaticAnalytics} from '../components/StaticAnalytics.tsx';
import {Icon} from '../components/Icon.tsx';
import {GuideIcon,GuideLink} from '../components/GuideIcon.tsx';
import {useEffect,useState} from 'react';
import {catalogDeadline} from '../../lib/catalog/display.ts';
import {shortProductName} from '../lib/product-presentation.ts';

export interface RuntimePageProps {
  kind:'home'|'show'|'howie'|'picks'|'product'|'held'|'random'|'guides'|'guide'|'privacy'|'missing';
  products:PublicCatalogProduct[];cards:CatalogCard[];related?:PublicCatalogProduct[];
  catalogRevision:string;version:string;next:string|null;poolSize:number;page?:number;
  action:string;guide?:Pick<GiftGuideDefinition,'slug'|'h1'|'intro'|'pickNotes'|'editorialSections'|'faqs'>;
  guides:Array<{slug:string;title:string;subtitle?:string}>;
  analytics:boolean;disclosures:Record<string,string>;
  photoIndex:string|null;photoSlots:string[];initialPhotoIndex?:PhotoIndex;
  initialShowPhotos?:Record<string,CatalogPhoto>;eligibleUntil:string|null;
  retailerNotes?:RetailerNote[];
  pickAlternatives?:Record<string,string>;
}
function Chrome({children,analytics,home}:{children:React.ReactNode;analytics:boolean;home:boolean}){
  return <>{analytics&&<StaticAnalytics/>}<a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header"><a className="wordmark" href="/" aria-label="Stupid Gifts home">stupid<span>.</span>gifts</a>
      <nav aria-label="Main navigation"><a className="nav-random" href="/random-gift"><Icon name="dice"/>Surprise me</a>
        <a className={home?undefined:'nav-secondary'} href="/gift-guides">Gift guides</a>
        <a href="/#catalog-search" className={home?'nav-search nav-secondary':'nav-search'}>Search</a></nav></header>
    {children}<footer><a className="wordmark" href="/">stupid<span>.</span>gifts</a>
      <p className="quiet">We may earn a commission. As an Amazon Associate we earn from qualifying purchases.</p>
      <p className="footer-partner"><a href={`mailto:${PUBLIC_CONTACT_EMAIL}?subject=Stupid%20Gifts%20partnership`}>Selling something stupid? Partner with us!</a></p>
      <div className="footer-bottom"><span>© Thirty Seven Inc.</span><a href="/gift-guides">Gift guides</a><a href="/random-gift">Surprise me</a>
        <a href="https://www.pinterest.com/stupid_gifts/" target="_blank" rel="noopener noreferrer">Pinterest<span className="sr-only"> (opens in a new tab)</span></a>
        <a href={`mailto:${PUBLIC_CONTACT_EMAIL}`}>Contact</a><a href="/privacy">Privacy</a></div></footer></>;
}
function Grid({products,show=false,context=show?'show-curated':'catalog',notes}:{products:PublicCatalogProduct[];show?:boolean;context?:string;notes?:GiftGuideDefinition['pickNotes']}){
  return <div className="catalog-grid" aria-label="Gifts">{products.map((p,index)=><ProductCard key={p.publicId} product={p}
    lead={show&&index===0} eager={show&&index<SHOW_PRIORITY_COUNT} context={context} guideNote={notes?.[p.id]}/>)}</div>;
}
function episodeTime(seconds:number){
  const hours=Math.floor(seconds/3600),minutes=Math.floor(seconds/60)%60;
  return (hours?hours+':'+String(minutes).padStart(2,'0'):minutes)+':'+String(seconds%60).padStart(2,'0');
}
function HowiesPicks({products,retailerNotes,pickAlternatives}:Pick<RuntimePageProps,'products'|'retailerNotes'|'pickAlternatives'>){
  return <><a className="back-link" href="/gift-guides">← Gift guides</a>
  <div className="page-heading"><p className="eyebrow"><GuideIcon slug="howies-picks"/>Howie Mandel Does Stuff</p>
    <h1>Howie’s Picks</h1><p>Find the gifts from the podcast, see what each guest wanted, or skip straight to the joke.</p>
    <nav className="podcast-links" aria-label="Jump to an episode">{episodes.map(e=><a key={e.anchor} href={'#'+e.anchor}>{e.guest}</a>)}</nav>
  </div>
  {episodes.map(e=><section key={e.anchor} id={e.anchor} className="podcast-pick">
    <p className="eyebrow">{e.date}</p><h2>{e.guest}</h2><p>{e.story}</p>
    <a className="text-action" href={`https://www.youtube.com/watch?v=${e.video}&t=${e.start}s`}>
      <span>Watch on YouTube at {episodeTime(e.start)}<span className="sr-only">: {e.guest}</span></span>
      <Icon name="arrow"/>
    </a>
    <div className="catalog-grid">{e.gifts.map(([id,name])=>{
      const original=products.find(p=>p.id===id);
      const note=retailerNotes?.find(n=>n.id===id);
      if(!original&&note)return <p key={id} className="quiet">
        <a href={'/gifts/'+note.slug} className="text-action">{name} · {note.model}<Icon name="arrow"/></a>
      </p>;
      const product=original??products.find(p=>p.id===pickAlternatives?.[id]);
      if(!product)return <p key={id} className="quiet">{name} · Not currently listed</p>;
      return <ProductCard key={id} product={product} context={'howies-picks:'+e.anchor}
        displayName={original?name:'Alternative: '+shortProductName(product.title)}/>;
    })}</div>
  </section>)}</>;
}
function FeaturedIn({id,guides=[]}:{id:string;guides?:RuntimePageProps['guides']}){
  const episode=episodes.find(e=>e.gifts.some(([giftId])=>giftId===id));
  if(!episode&&!guides.length)return null;
  return <nav className="related-guide-links" aria-label="Featured in">
    {episode&&<a className="guide-reference" href={'/howies-picks#'+episode.anchor}><GuideIcon slug="howies-picks"/>Howie’s Picks: {episode.guest}</a>}
    {guides.map(g=><GuideLink compact key={g.slug} slug={g.slug} title={g.title}/>)}
  </nav>;
}
function OtherRetailer({note}:{note:RetailerNote}){
  return <><GiftBackLink/>
    <article className="page-heading">
      <p className="eyebrow">Model {note.model}</p>
      <h1>{note.title}</h1>
      <p>{note.description}</p>
      <div id="gift-retailer-primary">
        <a className="button" href={note.url} target="_blank" rel="noopener noreferrer">
          View on {note.retailer}<Icon name="external"/><span className="sr-only"> (opens in a new tab)</span>
        </a>
        <p className="quiet">Check price, availability and shipping with the retailer.</p>
      </div>
    </article><FeaturedIn id={note.id}/></>;
}
function Detail({product,related=[],guides}:{product:PublicCatalogProduct;related?:PublicCatalogProduct[];guides:RuntimePageProps['guides']}){
  const retailer=product.source==='amazon'?'Amazon':'Etsy';
  return <><GiftBackLink/><article className="product-detail">
    <div className="detail-art retailer-art"><CatalogImage id={product.id} imageUrl={product.imageUrl} alt={product.title} className="object-contain" sizes="(max-width: 700px) 90vw, 55vw" priority/></div>
    <div className="detail-copy"><h1><GiftName name={shortProductName(product.title)}/></h1><CatalogDisclosure source={product.source} id={product.id}/>
      <CatalogDescription source={product.source} id={product.id} title={product.title} fallback={product.description}/>
      <div id="gift-retailer-primary" data-analytics-id={product.id} data-analytics-source={product.source} data-analytics-context="gift_page_primary_cta"
        data-analytics-expiry={product.eligibleUntil??undefined} data-analytics-permanent={product.eligibleUntil===null?'':undefined}>
        <a data-analytics-outbound="" href={product.affiliateUrl} target="_blank" rel="sponsored noopener noreferrer" className="button">Check price on {retailer}<Icon name="external"/><span className="sr-only"> (opens in a new tab)</span></a>
        <p className="quiet">We may earn a commission if you buy.</p></div>
      <ShareGift gift={product}/>
      {product.editorialWriteup&&<details className="editorial"><summary>More about this gift</summary>{product.editorialWriteup.split(/\n\s*\n/).map((p,i)=><p key={i}>{p}</p>)}</details>}
    </div></article>
    <FeaturedIn id={product.id} guides={guides}/>
    {related.length>0&&<section className="section-block"><div className="section-heading"><h2>You might also like</h2><a href="/random-gift" className="text-action">Surprise me</a></div><Grid products={related} context="gift_related"/></section>}</>;
}
export function RuntimeApp(props:RuntimePageProps){
  let content:React.ReactNode;
  const feed=<CatalogFeed initial={props.cards} next={props.next} page={props.page} catalogRevision={props.catalogRevision} version={props.version}/>;
  if(props.kind==='home'&&props.page&&props.page>1)content=<>
    <a className="back-link" rel="prev" href={props.page===2?'/':'/page/'+(props.page-1)}>← Previous page</a>
    <div className="opening-line"><h1>Browse gifts. <span>Page {props.page}</span></h1></div>{feed}</>;
  else if(props.kind==='home'||props.kind==='show')content=<><div className="opening-line"><h1>Stupid gifts. <span>Excellent taste.</span></h1></div>
    <Search action={props.action as '/'} autoSearch={props.kind!=='show'}>{props.kind==='show'
      ?<ShowLineup catalogRevision={props.catalogRevision} action={props.action}><Grid products={props.products} show/></ShowLineup>
      :<>{feed}
        <section className="section-block"><div className="section-heading"><h2>Gift guides</h2><a className="text-action" href="/gift-guides">All guides</a></div>
          <div className="guide-links">{props.guides.map(g=><GuideLink key={g.slug} slug={g.slug} title={g.title}/>)}
            <a href="/random-gift"><Icon name="dice" className="guide-icon"/>Surprise me<Icon name="chevron"/></a></div></section></>}
    </Search></>;
  else if(props.kind==='product')content=<Detail product={props.products[0]} related={props.related} guides={props.guides}/>;
  else if(props.kind==='held'&&props.retailerNotes?.[0])content=<OtherRetailer note={props.retailerNotes[0]}/>;
  else if(props.kind==='random')content=<><div className="page-heading"><h1>Something stupid, just for you.</h1></div>
    <RandomSelection initial={props.cards[0]} poolSize={props.poolSize} poolPath={`/catalog/${props.version}/random.json`} catalogRevision={props.catalogRevision} version={props.version}/></>;
  else if(props.kind==='guide'&&props.guide)content=<><a className="back-link" href="/gift-guides">← Gift guides</a>
    <div className="page-heading"><p className="eyebrow"><GuideIcon slug={props.guide.slug}/>Gift guides</p><h1>{props.guide.h1}</h1><p>{props.guide.intro}</p></div>
    <section className="guide-selection"><div className="section-heading"><h2>Gift ideas</h2><span className="quiet">{props.products.length} {props.products.length===1?'selection':'selections'}</span></div>
      {props.products.length?<Grid products={props.products} context={`gift_guide:${props.guide.slug}`} notes={props.guide.pickNotes}/>:<p>No matching gifts yet. <a href="/">Browse all gifts.</a></p>}</section>
    {props.guide.editorialSections?.map(s=><section className="section-block" key={s.title}><h2>{s.title}</h2>{s.paragraphs.map(p=><p key={p}>{p}</p>)}
      {s.links?.map(link=><GuideLink compact key={link.slug} slug={link.slug} title={link.label}/>)}</section>)}
    {Boolean(props.guide.faqs?.length)&&<section className="section-block"><h2>What to know before picking one.</h2>{props.guide.faqs?.map(faq=><article key={faq.question}><h3>{faq.question}</h3><p>{faq.answer}</p></article>)}</section>}
    {props.guides.length>0&&<section className="section-block"><h2>Keep browsing.</h2><div className="related-guide-links">{props.guides.map(g=><GuideLink compact key={g.slug} slug={g.slug} title={g.title}/>)}</div></section>}</>;
  else if(props.kind==='guides')content=<><div className="page-heading"><p className="eyebrow">Gift guides</p><h1>Find the right kind of stupid.</h1></div>
    <div className="guide-links"><GuideLink slug="howies-picks" title="Howie’s Picks" subtitle="See what Howie offered his guests and jump straight to the joke."/>
      {props.guides.map(g=><GuideLink key={g.slug} {...g}/>)}</div></>;
  else if(props.kind==='picks')content=<HowiesPicks {...props}/>;
  else if(props.kind==='privacy')content=<div className="prose"><h1>Privacy Policy</h1><p className="quiet">Last updated {privacyPolicyUpdated}</p><p>{privacyPolicyIntro.replaceAll('goose.gifts','stupid.gifts')}</p>
    {privacyPolicySections.map(s=><section key={s.title}><h2>{s.title}</h2>{s.body.map(p=><p key={p}>{p.replaceAll('goose.gifts','stupid.gifts')}</p>)}</section>)}</div>;
  else if(props.kind==='howie')content=<div className="page-heading"><h1>From the show</h1><a className="button" href="/howies-picks"><GuideIcon slug="howies-picks"/>See Howie’s Picks</a></div>;
  else content=<div className="page-heading">
    <h1>{props.kind==='held'?'Gift currently unavailable.':'That gift wandered off.'}</h1>
    {props.kind==='held'&&props.products[0]
      ?<ProductCard product={props.products[0]} context="gift_alternative" displayName={'Alternative: '+shortProductName(props.products[0].title)}/>
      :<p>{props.kind==='held'?'This gift is not currently available in the curated catalog.':'We couldn’t find that page.'}</p>}
    <a className="button" href="/">Browse all gifts</a></div>;
  return <Chrome analytics={props.analytics} home={props.kind==='home'&&props.page===1}><CatalogPhotos indexPath={props.photoIndex} photoSlots={props.photoSlots} initialIndex={props.initialPhotoIndex}
    initialPhotos={props.initialShowPhotos} editorialDisclosures={props.disclosures}>
    <Expiry until={props.eligibleUntil}><main id="main" className={`site-main${props.kind==='guide'?' guide-detail':''}`}>{content}</main></Expiry></CatalogPhotos></Chrome>;
}
function Expiry({until,children}:{until:string|null;children:React.ReactNode}){
  const [expired,setExpired]=useState(false);
  useEffect(()=>{const deadline=catalogDeadline(until);if(!Number.isFinite(deadline))return;
    const check=()=>{if(deadline<=Date.now())setExpired(true);};check();
    const timer=window.setTimeout(check,Math.max(0,Math.min(2_147_483_647,deadline-Date.now())));
    window.addEventListener('pageshow',check);document.addEventListener('visibilitychange',check);
    return()=>{window.clearTimeout(timer);window.removeEventListener('pageshow',check);document.removeEventListener('visibilitychange',check);};
  },[until]);
  return expired?<main id="main" className="site-main"><div className="page-heading"><h1>These gifts need a fresh look.</h1><p>This saved page has expired. <a href="/">Browse the current gifts.</a></p></div></main>:children;
}
