import Image from 'next/image';
import {featuredProjects, films} from '@/lib/profile';
import {getPublicProfile} from '@/lib/profile-store';
import {displayNameParts, profileDescription} from '@/lib/profile-core';
import {getProjects} from '@/lib/github';
import {getSpotifyTracks} from '@/lib/spotify';
import {Navigation, SiteEffects, CopyDiscord} from '@/components/site-chrome';
import {HeroScene} from '@/components/hero-scene';
import {ProjectExplorer} from '@/components/project-explorer';
import {Arrow, Asterisk} from '@/components/icons';
import {MusicSection} from '@/components/music-player';
import {EntryGate} from '@/components/entry-gate';
import {CredentialsSection} from '@/components/credentials';
import {OwnerMenu} from '@/components/owner-menu';
export const revalidate = 3600;

export default async function Home() {
  const profile = await getPublicProfile();
  const name = displayNameParts(profile.name);
  const firstName = profile.name.split(/\s+/)[0];
  const [projects, spotify] = await Promise.all([getProjects(profile.githubUsername), getSpotifyTracks(profile.spotifyUserId)]);
  const featured = featuredProjects.flatMap(feature => {
    const repo = projects.repositories.find(r => r.name === feature.name && !r.fork && !r.archived);
    return repo ? [{...feature, repo}] : [];
  });
  return <>
    <EntryGate/><SiteEffects/><Navigation name={profile.name}/><OwnerMenu/>
    <main id="main">
      <section className="hero section-shell" id="top" aria-labelledby="hero-title">
        <div className="hero-topline mono"><span><i className="status-dot"/> A PERSONAL CORNER OF THE INTERNET</span><span className="hero-location">{profile.country.toUpperCase()} <span aria-hidden="true">↗</span></span></div>
        <div className="hero-grid"><div className="hero-copy"><p className="mono hero-intro">HEY, I’M</p><h1 id="hero-title">{name.first}{name.last && <><br/><span>{name.last}<span className="name-period">.</span></span></>}<Asterisk className="name-star"/></h1><h2>Building things.<br/>Finding my <em>own way.</em></h2><p className="hero-description">{profileDescription(profile)}</p><div className="hero-actions"><a className="button button-blue" href="#work">Explore my projects <Arrow/></a><a className="text-link" href="#about">About me <Arrow diagonal className="arrow-down"/></a></div></div><HeroScene profile={profile}/></div>
        <div className="hero-bottom mono"><span>BASED IN {profile.country.toUpperCase()} · STILL FIGURING IT OUT</span><a href="#work">SCROLL TO EXPLORE <span aria-hidden="true">↓</span></a></div>
      </section>

      <div className="interest-ticker" aria-hidden="true"><div className="ticker-track">{[0, 1, 2].map(n => <div className="ticker-group" key={n}>{['CODE', 'SKATE', 'EXPLORE', 'MAKE THINGS', 'WATCH FILMS'].map(word => <span key={word}>{word}<Asterisk/></span>)}</div>)}</div></div>

      <section className="work section-shell section-space" id="work" aria-labelledby="work-title"><div className="section-title reveal"><div><span className="mono eyebrow">01 / THINGS I’VE PUT INTO THE WORLD</span><h2 id="work-title">Less talking.<br/><em>More making.</em><span className="heading-period"><Arrow diagonal className="arrow-down"/></span></h2></div><p>A collection of ideas that made it out of my head and into a browser. Always a work in progress.</p></div>
        {featured.length > 0 && <div className="featured-grid">{featured.map((project, index) => <article className={`featured-project feature-${project.cover} reveal`} key={project.name}>
          <a className={`project-cover cover-${project.cover}`} href={project.repo.url} target="_blank" rel="noopener noreferrer" aria-label={`View ${project.title} on GitHub`}>
            <div className="cover-topline mono"><span>SELECTED WORK / 0{index + 1}</span><span>{project.repo.language ?? 'PROJECT'}</span></div>
            {project.cover === 'campus' ? <div className="campus-art" aria-hidden="true"><div className="campus-lines"/><span className="campus-a">a.</span><div className="campus-art-text">ANWAL<br/>DIGITAL<span>KHÉNIFRA, MOROCCO</span></div><div className="campus-stamp">IDEA →<br/>REALITY</div></div> : <div className="portfolio-art" aria-hidden="true"><span>hello,<br/><em>internet.</em></span><Asterisk/><span className="portfolio-url mono">bouya.xyz / personal space</span></div>}
            <span className="cover-arrow"><Arrow diagonal/></span>
          </a><div className="featured-description"><div><span className="mono feature-kind">{project.kind}</span><h3>{project.title}</h3><p>{project.summary}</p></div><div className="feature-actions"><a className="text-link" href={project.repo.url} target="_blank" rel="noopener noreferrer">View code <Arrow diagonal/></a>{project.repo.demo && <a className="text-link" href={project.repo.demo} target="_blank" rel="noopener noreferrer">Live demo <Arrow diagonal/></a>}</div></div>
        </article>)}</div>}
        <div className="reveal"><ProjectExplorer initial={projects}/></div>
      </section>

      <section className="about-section" id="about" aria-labelledby="about-title"><div className="section-shell about-grid section-space"><div className="about-left reveal"><span className="mono eyebrow">02 / THE PERSON BEHIND THE TABS</span><div className="about-portrait"><Image src={profile.imageSrc} alt={`${profile.name}’s chosen profile picture`} width={300} height={300} sizes="(max-width: 600px) 220px, 300px"/><span className="portrait-caption mono">{firstName.toUpperCase()}{profile.nickname && ` / ALSO KNOWN AS ${profile.nickname.toUpperCase()}`}</span><Asterisk/></div><p className="handwritten about-note">still becoming.</p></div><div className="about-copy reveal"><h2 id="about-title">A curious mind.<br/>A few too many<br/><em>open tabs.</em></h2><p>Hey, I’m {firstName}, a {profile.age}-year-old {profile.role}{profile.school && <> at <strong>{profile.school}</strong></>} in {profile.country}.</p>{profile.bio.split(/\n\s*\n/).filter(Boolean).map((paragraph, i) => <p key={i}>{paragraph}</p>)}<div className="interest-labels">{profile.interests.map(interest => <span key={interest}>{interest}</span>)}</div></div></div></section>

      <section className="exploring section-shell section-space" aria-labelledby="exploring-title"><div className="section-title reveal"><div><span className="mono eyebrow">03 / CURRENT DIRECTION, NO FINAL DESTINATION</span><h2 id="exploring-title">Following the<br/><em>interesting bits.</em></h2></div><p>I don’t have it all figured out.<br/>That’s kind of the point.</p></div><div className="exploration-list">
        {[{no: '01', symbol: '</>', title: 'An idea → something useful', text: 'Turning the little “what if?” moments into websites and apps people can actually use.'}, {no: '02', symbol: '{?}', title: 'Looking beneath the surface', text: 'Exploring cybersecurity, asking how systems work, and learning how to make things safer.'}, {no: '03', symbol: '↻', title: 'Try. Break. Learn. Repeat.', text: 'Experimenting, making mistakes, and getting a little further than I was yesterday.'}, {no: '04', symbol: '↗', title: 'Away from the keyboard', text: 'Skating, watching films, and finding ideas in places that don’t come with a screen.'}].map(item => <div className="exploration-row reveal" key={item.no}><span className="mono exploration-number">{item.no}</span><span className="exploration-symbol" aria-hidden="true">{item.no === '04' ? <Arrow diagonal/> : item.symbol}</span><h3>{item.title}</h3><p>{item.text}</p></div>)}
      </div></section>

      <CredentialsSection/>
      <section className="offscreen-section" id="offscreen" aria-labelledby="offscreen-title"><div className="section-shell section-space"><div className="section-title reveal"><div><span className="mono eyebrow">04 / WHEN THE LAPTOP CLOSES</span><h2 id="offscreen-title">A life beyond<br/><em>the semicolon.</em></h2></div><span className="offscreen-mark" aria-hidden="true">&</span></div><div className="culture-grid">
        <div className="shows-block reveal"><div className="mini-heading"><span className="mono">THE SERIES SHELF</span><Arrow diagonal className="arrow-down-left"/></div><h3>One more episode.</h3><p>Stories, complicated characters, and the occasional questionable decision.</p><ol className="show-list">{profile.shows.map((show, i) => <li key={show}><span className="mono">0{i + 1}</span><span className={`show-title show-${i}`}>{show}</span><span className="show-star" aria-hidden="true">✳</span></li>)}</ol></div>
        <MusicSection tracks={spotify.available ? spotify.tracks : []} profile={profile}/>
      </div><div className="films-block reveal"><div className="films-heading"><div><span className="mono eyebrow">A FEW FILM PICKS / 2026 EDITION</span><h3>For the next movie night.</h3></div><p>Three picks from this year’s<br/>well-reviewed films.</p></div><div className="film-grid">{films.map((film, i) => <a className={`film-ticket film-${film.theme}`} href={film.url} key={film.title} target="_blank" rel="noopener noreferrer"><div className="film-art" aria-hidden="true">{film.theme === 'space' ? <><i className="film-orbit orbit-one"/><i className="film-orbit orbit-two"/><span className="film-planet"/></> : film.theme === 'nature' ? <><i className="nature-leaf leaf-one"/><i className="nature-leaf leaf-two"/><i className="nature-leaf leaf-three"/></> : <><i className="play-square"/><i className="play-circle"/><i className="play-triangle"/></>}</div><div className="film-ticket-top mono"><span>ADMIT ONE / 0{i + 1}</span><span>{film.year}</span></div><h4>{film.title}</h4><div className="film-ticket-bottom"><span className="mono">{film.genre}</span><Arrow diagonal/></div></a>)}</div><p className="film-footnote mono">ORIGINAL TYPOGRAPHIC COVERS. NO SPOILERS INCLUDED.</p></div></div></section>

      <section className="contact section-shell section-space" id="contact" aria-labelledby="contact-title"><div className="contact-heading reveal"><span className="mono eyebrow">05 / GOOD THINGS START WITH A CONVERSATION</span><h2 id="contact-title">Have an idea?<br/><em>Say hi.</em><Asterisk/></h2><p>Something to build, a film to recommend,<br/>or just a hello. I’m around.</p></div><div className="social-links reveal"><a className="social-row" href={profile.github} target="_blank" rel="noopener noreferrer"><span className="social-name">GitHub</span><span className="social-handle">{profile.githubUsername}</span><Arrow diagonal/></a>{profile.instagram && <a className="social-row" href={profile.instagram} target="_blank" rel="noopener noreferrer"><span className="social-name">Instagram</span><span className="social-handle">{profile.instagramUsername}</span><Arrow diagonal/></a>}{profile.discord && <CopyDiscord username={profile.discord}/>}</div></section>
    </main>
    <footer className="site-footer section-shell"><a href="#top" className="footer-logo" aria-label="Back to top">b.</a><p>{profile.name} — Built with curiosity.</p><span className="mono">© {new Date().getFullYear()}</span><a className="back-to-top mono" href="#top">BACK TO TOP <span aria-hidden="true">↑</span></a></footer>
  </>;
}
