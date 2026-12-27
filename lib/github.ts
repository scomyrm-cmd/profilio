import 'server-only';
import {cache} from 'react';
import snapshot from '@/data/projects-snapshot.json';
import {fetchAllPublicRepositories, type ProjectCollection, type Repository} from './github-core';
import {profile, unavailableDemos} from './profile';

export const getProjects = cache(async (username = profile.githubUsername): Promise<ProjectCollection> => {
  try {
    const repositories = await fetchAllPublicRepositories(username,
      (url, init) => fetch(url, {...init, next: {revalidate: 3600, tags: ['github-projects']}}), process.env.GITHUB_TOKEN);
    return {repositories: repositories.map(repo => unavailableDemos.has(repo.name) ? {...repo, demo: null} : repo), status: 'live', fetchedAt: new Date().toISOString()};
  } catch {
    if (username !== profile.githubUsername) return {repositories: [], status: 'unavailable', fetchedAt: new Date().toISOString()};
    return {repositories: snapshot.repositories as Repository[], status: snapshot.repositories.length ? 'snapshot' : 'unavailable', fetchedAt: snapshot.fetchedAt};
  }
});
