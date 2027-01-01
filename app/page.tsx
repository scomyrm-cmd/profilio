import type { CSSProperties } from 'react';
import Image from 'next/image';
import { featuredProjects, films } from '@/lib/profile';
import { getPublicProfile } from '@/lib/profile-store';
import { displayNameParts, profileDescription } from '@/lib/profile-core';
import { getProjects } from '@/lib/github';
import { getSpotifyTracks } from '@/lib/spotify';
import { Navigation, SiteEffects, CopyDiscord } from '@/components/site-chrome';
import { Gamepad2, Github, ArrowDownRight, Film, GraduationCap } from 'lucide-react';
import { HeroScene, Skateboard } from '@/components/hero-scene';
import { ProjectExplorer } from '@/components/project-explorer';
import { Arrow, OrbitMark } from '@/components/icons';
import { MusicSection } from '@/components/music-player';
import { EntryGate } from '@/components/entry-gate';
import { CredentialsSection } from '@/components/credentials';
import { OwnerMenu } from '@/components/owner-menu';
export const revalidate = 3600;

export default async function Home() {
  const profile = await getPublicProfile();
  const name = displayNameParts(profile.name);
  const firstName = profile.name.split(/\s+/)[0];
  const [projects, spotify] = await Promise.all([
    getProjects(profile.githubUsername),
    getSpotifyTracks(profile.spotifyUserId),
  ]);
  const featured = featuredProjects.flatMap((feature) => {
    const repo = projects.repositories.find((r) => r.name === feature.name && !r.fork && !r.archived);
    return repo ? [{ ...feature, repo }] : [];
  });
  return (
    <>
      <EntryGate />
      <SiteEffects />
      <Navigation name={profile.name} />
      <OwnerMenu />
      <main id="main">
        <HeroScene>
          <div className="hero-copy">
            <a className="profile-sticker" href="#about">
              <Image src={profile.imageSrc} width={40} height={40} priority alt="" />
              <span>Hey, I’m {profile.nickname || firstName}</span>
            </a>
            <h1
              id="hero-title"
              aria-label={profile.name}
              className={Math.max(name.first.length, name.last.length) > 11 ? 'long-name' : ''}
            >
              <span>{name.first}</span>
              {name.last && <em>{name.last}.</em>}
            </h1>
            <p className="hero-description">{profileDescription(profile)}</p>
            <div className="hero-actions">
              <a className="button button-blue" href="#work">
                Explore my projects <ArrowDownRight size={19} />
              </a>
              <a className="button" href={profile.github} target="_blank" rel="noopener noreferrer">
                <Github size={18} /> GitHub <Arrow diagonal />
              </a>
            </div>
          </div>
        </HeroScene>
        <div className="interest-ticker" aria-hidden="true">
          <div className="ticker-track">
            {[0, 1, 2].map((n) => (
              <div className="ticker-group" key={n}>
                {profile.interests.map((word) => (
                  <span key={word}>
                    {word}
                    <OrbitMark />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
        <section className="work section-shell section-space" id="work" aria-labelledby="work-title">
          <div className="section-title reveal">
            <div>
              <span className="mono eyebrow">01 / Projects</span>
              <h2 id="work-title">
                Selected <em>work.</em>
              </h2>
            </div>
            <a className="text-link" href="#repositories">
              All repositories <ArrowDownRight size={18} />
            </a>
          </div>
          {featured.length > 0 && (
            <div className="featured-grid">
              {featured.map((project, index) => (
                <article className={`featured-project feature-${project.cover} reveal`} key={project.name}>
                  <a
                    className={`project-cover cover-${project.cover}`}
                    href={project.repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`View ${project.title} on GitHub`}
                  >
                    <div className="cover-topline mono">
                      <span>
                        0{index + 1} / {project.repo.language ?? 'Web'}
                      </span>
                    </div>
                    {project.cover === 'campus' ? (
                      <div className="campus-art" aria-hidden="true">
                        <GraduationCap strokeWidth={1.4} />
                        <span>
                          Anwal<small>Collège · Khénifra</small>
                        </span>
                      </div>
                    ) : (
                      <div className="portfolio-art" aria-hidden="true">
                        <OrbitMark />
                        bouya<span>.</span>
                      </div>
                    )}
                    <span className="cover-arrow">
                      <Arrow diagonal />
                    </span>
                  </a>
                  <div className="featured-description">
                    <div>
                      <span className="mono feature-kind">{project.kind}</span>
                      <h3>{project.title}</h3>
                      <p>{project.summary}</p>
                    </div>
                    <div className="feature-actions">
                      <a
                        className="text-link"
                        href={project.repo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View code <Arrow diagonal />
                      </a>
                      {project.repo.demo && (
                        <a
                          className="text-link"
                          href={project.repo.demo}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Live demo <Arrow diagonal />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
          <div className="reveal">
            <ProjectExplorer initial={projects} github={profile.github} />
          </div>
        </section>

        <section className="about-section" id="about" aria-labelledby="about-title">
          <div className="section-shell about-grid section-space">
            <div className="about-left reveal">
              <div className="about-portrait">
                <Image
                  src={profile.imageSrc}
                  alt={profile.name + '’s profile picture'}
                  width={480}
                  height={480}
                  sizes="(max-width: 760px) 80vw, 420px"
                />
                <span className="portrait-caption mono">
                  {profile.nickname || firstName} / {profile.country}
                </span>
              </div>
              <Skateboard />
            </div>
            <div className="about-copy reveal">
              <span className="mono eyebrow">02 / About me</span>
              <h2 id="about-title">
                A curious <em>mind.</em>
              </h2>
              <p>
                I’m {firstName}, a {profile.age}-year-old {profile.role}
                {profile.school && (
                  <>
                    {' '}
                    at <strong>{profile.school}</strong>
                  </>
                )}{' '}
                in {profile.country}.
              </p>
              {profile.bio
                .split(/\n\s*\n/)
                .filter(Boolean)
                .map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
            </div>
          </div>
        </section>
        <CredentialsSection />
        <section className="offscreen-section" id="offscreen" aria-labelledby="offscreen-title">
          <div className="section-shell section-space">
            <div className="section-title reveal">
              <div>
                <span className="mono eyebrow">04 / Off screen</span>
                <h2 id="offscreen-title">
                  After <em>hours.</em>
                </h2>
              </div>
            </div>
            <a href="/play" className="bay-preview reveal">
              <div>
                <span className="mono"><Gamepad2 size={21} /> SCOMY Arcade</span>
                <h3>Bouya <em>Bay.</em></h3>
                <p>Drive, walk or skate around my world. Find 16 hidden interests and tune your Coast GT.</p>
                <span className="button button-blue">Play now <Arrow diagonal /></span>
              </div>
            </a>
            <div className="culture-grid">
              {profile.shows.length > 0 && (
                <div className="shows-block reveal">
                  <div className="mini-heading">
                    <span className="mono">Favorite series</span>
                    <Film size={22} />
                  </div>
                  <h3>
                    One more <em>episode.</em>
                  </h3>
                  <ol className="show-list">
                    {profile.shows.map((show, i) => (
                      <li key={show} style={{ '--order': i } as CSSProperties}>
                        <span className="mono">{String(i + 1).padStart(2, '0')}</span>
                        <span className="show-title">{show}</span>
                        <OrbitMark />
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              <MusicSection tracks={spotify.available ? spotify.tracks : []} profile={profile} />
            </div>
            <div className="films-block reveal">
              <div className="films-heading">
                <h3>
                  Movie night <em>picks.</em>
                </h3>
              </div>
              <div className="film-grid">
                {films.map((film, i) => (
                  <a
                    className={`film-ticket film-${film.theme}`}
                    href={film.url}
                    key={film.title}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <div className="film-art" aria-hidden="true">
                      {film.theme === 'space' ? (
                        <>
                          <i className="film-orbit orbit-one" />
                          <i className="film-orbit orbit-two" />
                          <span className="film-planet" />
                        </>
                      ) : film.theme === 'nature' ? (
                        <>
                          <i className="nature-leaf leaf-one" />
                          <i className="nature-leaf leaf-two" />
                          <i className="nature-leaf leaf-three" />
                        </>
                      ) : (
                        <>
                          <i className="play-square" />
                          <i className="play-circle" />
                          <i className="play-triangle" />
                        </>
                      )}
                    </div>
                    <div className="film-ticket-top mono">
                      <span>ADMIT ONE / 0{i + 1}</span>
                      <span>{film.year}</span>
                    </div>
                    <h4>{film.title}</h4>
                    <div className="film-ticket-bottom">
                      <span className="mono">{film.genre}</span>
                      <Arrow diagonal />
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="contact section-shell section-space" id="contact" aria-labelledby="contact-title">
          <div className="contact-heading reveal">
            <span className="mono eyebrow">05 / Contact</span>
            <h2 id="contact-title">
              Say <em>hi.</em>
            </h2>
            <p>Send me a project idea or your next film recommendation.</p>
          </div>
          <div className="social-links reveal">
            <a className="social-row" href={profile.github} target="_blank" rel="noopener noreferrer">
              <span className="social-name">GitHub</span>
              <span className="social-handle">{profile.githubUsername}</span>
              <Arrow diagonal />
            </a>
            {profile.instagram && (
              <a className="social-row" href={profile.instagram} target="_blank" rel="noopener noreferrer">
                <span className="social-name">Instagram</span>
                <span className="social-handle">{profile.instagramUsername}</span>
                <Arrow diagonal />
              </a>
            )}
            {profile.discord && <CopyDiscord username={profile.discord} />}
          </div>
        </section>
      </main>
      <footer className="site-footer section-shell">
        <a href="#top" className="footer-logo" aria-label="Back to top">
          <OrbitMark />
        </a>
        <p>{profile.name}</p>
        <span className="mono">© {new Date().getFullYear()}</span>
        <a className="back-to-top mono" href="#top">
          BACK TO TOP <span aria-hidden="true">↑</span>
        </a>
      </footer>
    </>
  );
}
