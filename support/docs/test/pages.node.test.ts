import { describe, expect, it } from 'vite-plus/test';
import { pages } from '../lib/pages.ts';
import { addresses, read } from './site.ts';

const html = new Map(
  await Promise.all(addresses.map(async (address) => [address, await read(address)] as const)),
);

/** The ids on a page, less those in shadow roots, which are out of a link's reach. */
function ids(address: string): string[] {
  const light = html.get(address)!.replace(/<template shadowroot[\s\S]*?<\/template>/g, '');
  return [...light.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id!);
}

describe('the built site', () => {
  it('has every page, and the first', () => {
    expect(addresses).toEqual(['/', ...pages.map(({ url }) => url)].sort());
  });

  it.each(addresses)('%s links only to what is there', (address) => {
    const broken = [...html.get(address)!.matchAll(/<a [^>]*href="([#/][^"]*)"/g)]
      .map(([, href]) => href!)
      .filter((href) => {
        const [to = '', anchor] = href.split('#');
        const target = to === '' ? address : to;
        if (!html.has(target)) return true;
        return anchor !== undefined && !ids(target).includes(anchor);
      });
    expect(broken).toEqual([]);
  });

  it.each(addresses)('%s uses an id once', (address) => {
    const all = ids(address);
    expect(all.filter((id, index) => all.indexOf(id) !== index)).toEqual([]);
  });

  it.each(addresses)('%s arrives with its components drawn', (address) => {
    const bare = [
      ...html
        .get(address)!
        .matchAll(/<((?:ls|docs)-[a-z-]+)(?:\s[^>]*)?>(?!<template shadowroot)/g),
    ].map(([, name]) => name);
    // The grid and its demo are drawn in the browser, where they can be measured.
    expect(bare.filter((name) => name !== 'docs-exchange')).toEqual([]);
  });
});
