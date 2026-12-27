import './fonts.css.ts';
import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { Film } from './Film.tsx';

const empty: any = { film: { format: { width: 1920, height: 1080, fps: 30 }, theme: { colors: { background: '#111' }, type: {} }, scenes: [], frames: 1 }, assets: {}, icons: {} };
registerRoot(() => <Composition id="film" component={Film as any} width={1920} height={1080} fps={30} durationInFrames={1} defaultProps={empty}
  calculateMetadata={({ props }: any) => ({ width: props.film.format.width, height: props.film.format.height, fps: props.film.format.fps, durationInFrames: Math.max(1, props.film.frames) })} />);
