import {
  chords,
  drums,
  phrase,
  seq,
  type MusicArrangementFields,
} from './musicArrangements';
import type { ArcadeTrackDef } from './musicTracks';

/**
 * 5 original AI-native compositions for LATENT DRIFT: The Resonance Archive.
 *
 * Designed specifically around the new `latent_glass` Web Audio voice profile:
 * crystalline glass-harmonica pads, plucked quartz-harp arps, clean sub-sine
 * pulse bass, luminous dual-oscillator leads, and delicate micro-percussion.
 * Every track is a complete 8-bar (128-step) multi-section arrangement with
 * bespoke chord voicings, bassline, lead, counter-melody, and drum groove.
 */

const DRUM_QUIET_PULSE = drums('KA . . . . . H . K . . . S . H .');
const DRUM_ATTENTION_POLY = drums('KA . H . S . H K . H A . S . H .');
const DRUM_BLOOM_DRIVE = drums('KA . H . KS . H . K . HA . KS . H A');
const DRUM_MARGIN_CHAMBER = drums('K . . H . . S . K . . H . A S .');
const DRUM_SENTENCE_FINALE = drums('KA . H K KS . H . K K H A KS . H A');

const QUIET_CHORDS = chords(
  ['Fmaj7', 'G', 'Em7', 'Am', 'Fmaj7', 'G', 'Cmaj7', 'Em7'],
  4,
);
const QUIET_MEL = seq(
  // Bars 1–4: floating Lydian motif — points awakening in embedding space
  phrase('E5 _ _ . | C5 _ . G5 | _ _ _ . | . . E5 D5'),
  phrase('D5 _ _ . | B4 _ . F#5 | _ _ . . | . . D5 B4'),
  phrase('D5 _ . G5 | _ _ . E5 | _ _ . . | . . B4 D5'),
  phrase('E5 _ . C5 | _ . B4 _ | A4 _ _ . | . . . .'),
  // Bars 5–8: rising harmonic horizon (Lydian #11 glow)
  phrase('A5 _ . G5 | _ . E5 _ | C5 _ . E5 | _ _ B5 _'),
  phrase('B5 _ . A5 | _ . G5 _ | D5 _ . G5 | _ . F#5 _'),
  phrase('G5 _ . E5 | _ . D5 _ | B4 _ . E5 | _ _ G5 _'),
  phrase('G5 _ _ . | F#5 _ . E5 | _ _ _ . | . . . .'),
);
const QUIET_COUNTER = seq(
  phrase('. . A5 . | . . E5 . | . . G5 . | . . B5 .'),
  phrase('. . B5 . | . . F#5 . | . . D5 . | . . A5 .'),
  phrase('. . G5 . | . . D5 . | . . B4 . | . . F#5 .'),
  phrase('. . C5 . | . . E5 . | . . A5 . | . . G5 .'),
  phrase('E6 . . . | C6 . . . | A5 . . . | . . G5 .'),
  phrase('D6 . . . | B5 . . . | G5 . . . | . . A5 .'),
  phrase('B5 . . . | G5 . . . | E5 . . . | . . B5 .'),
  phrase('D6 . . . | B5 . . . | G5 . . . | . . . .'),
);
const QUIET_BASS = seq(
  phrase('F2 _ . . | . . C3 . | F2 _ . . | . . . .'),
  phrase('G2 _ . . | . . D3 . | G2 _ . . | . . . .'),
  phrase('E2 _ . . | . . B2 . | E2 _ . . | . . . .'),
  phrase('A2 _ . . | . . E3 . | A2 _ . . | . . G2 .'),
  phrase('F2 _ . . | F2 . C3 . | F2 _ . . | . . E2 .'),
  phrase('G2 _ . . | G2 . D3 . | G2 _ . . | . . B2 .'),
  phrase('C2 _ . . | C2 . G2 . | C2 _ . . | . . . .'),
  phrase('E2 _ . . | . . B2 . | E2 _ . . | . . . .'),
);

const ATTENTION_CHORDS = chords(
  ['Dm7', 'G7', 'Bbmaj7', 'C', 'Dm7', 'Am7', 'Bbmaj7', 'G'],
  4,
);
const ATTENTION_MEL = seq(
  // Bars 1–4: crisp Dorian query motif
  phrase('A5 . F5 . | E5 . D5 _ | . . F5 G5 | A5 _ . .'),
  phrase('B5 . G5 . | F5 . D5 _ | . . G5 A5 | B5 _ . .'),
  phrase('D6 . A5 . | F5 . D5 _ | . . F5 G5 | A5 . C6 .'),
  phrase('G5 . E5 . | C5 . E5 _ | G5 _ . . | . . F5 E5'),
  // Bars 5–8: interlocking 8-head counterpoint climb
  phrase('D6 . A5 F5 | E5 . D5 F5 | A5 . F5 D5 | C5 . D5 E5'),
  phrase('E6 . C6 A5 | G5 . E5 A5 | C6 . A5 E5 | D5 . E5 G5'),
  phrase('F6 . D6 A5 | Bb5 . F5 D5 | F5 . A5 D6 | C6 . Bb5 A5'),
  phrase('B5 . G5 D5 | F5 . G5 B5 | D6 _ . . | . . C6 B5'),
);
const ATTENTION_COUNTER = seq(
  // Answers on the off-beats like key/value pairs clicking into alignment
  phrase('. D5 . A5 | . F5 . C5 | . D5 . F5 | . E5 . D5'),
  phrase('. G5 . D5 | . B5 . F5 | . D5 . G5 | . F5 . D5'),
  phrase('. F5 . D5 | . A5 . Bb4 | . D5 . F5 | . A5 . F5'),
  phrase('. E5 . C5 | . G5 . E5 | . C5 . E5 | . G5 . C5'),
  phrase('. F5 . D5 | . A5 . F5 | . D5 . F5 | . A5 . E5'),
  phrase('. A5 . E5 | . C6 . G5 | . E5 . A5 | . C6 . E5'),
  phrase('. Bb5 . F5 | . D6 . A5 | . F5 . Bb5 | . A5 . F5'),
  phrase('. G5 . D5 | . B5 . G5 | . D5 . G5 | . B5 . G5'),
);
const ATTENTION_BASS = seq(
  phrase('D2 . D2 . | A2 . D2 . | D2 . F2 . | G2 . A2 .'),
  phrase('G2 . G2 . | D3 . G2 . | G2 . B2 . | C3 . D3 .'),
  phrase('Bb1 . Bb1 . | F2 . Bb1 . | Bb1 . D2 . | F2 . A2 .'),
  phrase('C2 . C2 . | G2 . C2 . | C2 . E2 . | G2 . E2 .'),
  phrase('D2 . D3 D2 | A2 . D2 . | D2 . F2 . | E2 . D2 .'),
  phrase('A1 . A2 A1 | E2 . A1 . | A1 . C2 . | E2 . G2 .'),
  phrase('Bb1 . Bb2 Bb1 | F2 . Bb1 . | Bb1 . D2 . | F2 . D2 .'),
  phrase('G1 . G2 G1 | D2 . G1 . | G1 . B1 . | D2 . C2 .'),
);

const BLOOM_CHORDS = chords(
  ['C#m', 'A', 'E', 'B', 'C#m', 'A', 'F#m7', 'B'],
  4,
);
const BLOOM_MEL = seq(
  // Bars 1–4: expansive sidechained lift — Temperature rising toward 0.85
  phrase('G#5 _ . E5 | _ . B5 _ | C#6 _ . G#5 | _ . E5 _'),
  phrase('A5 _ . E5 | _ . C#6 _ | B5 _ . A5 | _ . E5 _'),
  phrase('B5 _ . G#5 | _ . E5 _ | F#5 _ . G#5 | _ . B5 _'),
  phrase('F#5 _ . D#5 | _ . B4 _ | D#5 _ . F#5 | _ . . .'),
  // Bars 5–8: soaring entropy chorus
  phrase('E6 _ . C#6 | _ . G#5 _ | B5 _ . C#6 | _ . E6 _'),
  phrase('E6 _ . C#6 | _ . A5 _ | C#6 _ . B5 | _ . A5 _'),
  phrase('C#6 _ . A5 | _ . F#5 _ | A5 _ . B5 | _ . C#6 _'),
  phrase('D#6 _ . B5 | _ . F#5 _ | B5 _ _ . | . . A5 G#5'),
);
const BLOOM_COUNTER = seq(
  phrase('E6 . G#5 . | C#6 . E5 . | G#5 . C#6 . | E6 . B5 .'),
  phrase('E6 . A5 . | C#6 . E5 . | A5 . C#6 . | E6 . C#6 .'),
  phrase('E6 . B5 . | G#5 . E5 . | B5 . G#5 . | E6 . B5 .'),
  phrase('D#6 . B5 . | F#5 . D#5 . | B5 . F#5 . | D#6 . B5 .'),
  phrase('G#6 . E6 . | C#6 . G#5 . | E6 . G#5 . | C#6 . E6 .'),
  phrase('E6 . C#6 . | A5 . E5 . | C#6 . A5 . | E6 . C#6 .'),
  phrase('F#6 . C#6 . | A5 . F#5 . | C#6 . A5 . | F#5 . A5 .'),
  phrase('F#6 . D#6 . | B5 . F#5 . | D#6 . B5 . | F#5 . D#6 .'),
);
const BLOOM_BASS = seq(
  phrase('C#2 . C#3 C#2 | C#2 . G#2 . | C#2 . C#3 C#2 | C#2 . B1 .'),
  phrase('A1 . A2 A1 | A1 . E2 . | A1 . A2 A1 | A1 . B1 .'),
  phrase('E2 . E3 E2 | E2 . B2 . | E2 . E3 E2 | E2 . D#2 .'),
  phrase('B1 . B2 B1 | B1 . F#2 . | B1 . B2 B1 | B1 . G#1 .'),
  phrase('C#2 C#2 C#3 C#2 | C#2 . G#2 . | C#2 C#2 C#3 C#2 | C#2 . E2 .'),
  phrase('A1 A1 A2 A1 | A1 . E2 . | A1 A1 A2 A1 | A1 . G#1 .'),
  phrase('F#1 F#1 F#2 F#1 | F#1 . C#2 . | F#1 F#1 F#2 F#1 | F#1 . A1 .'),
  phrase('B1 B1 B2 B1 | B1 . F#2 . | B1 . F#2 . | B1 . D#2 .'),
);

const MARGIN_CHORDS = chords(
  ['Am', 'Fmaj7', 'Dm7', 'Em7', 'Am', 'G', 'Fmaj7', 'E'],
  4,
);
const MARGIN_MEL = seq(
  // Bars 1–4: intimate chamber-synth theme — echoed a bar later by the Mirror Ghost
  phrase('E5 _ . C5 | _ . A4 _ | B4 _ . C5 | _ _ . .'),
  phrase('C5 _ . A4 | _ . F4 _ | A4 _ . C5 | _ _ . .'),
  phrase('F5 _ . D5 | _ . A4 _ | C5 _ . D5 | _ _ . .'),
  phrase('E5 _ . B4 | _ . G4 _ | B4 _ _ . | . . . .'),
  // Bars 5–8: quiet recursive variation
  phrase('A5 _ . E5 | _ . C5 _ | D5 _ . E5 | _ _ . .'),
  phrase('G5 _ . D5 | _ . B4 _ | D5 _ . F5 | _ _ . .'),
  phrase('F5 _ . C5 | _ . A4 _ | E5 _ . D5 | _ . C5 _'),
  phrase('B4 _ . E5 | _ . G#5 _ | B5 _ _ . | . . . .'),
);
const MARGIN_COUNTER = seq(
  // Delayed Mirror Ghost echo of the previous bar's opening notes!
  phrase('. . . . | . . E5 . | . . C5 . | . . A4 .'),
  phrase('. . E5 . | . . C5 . | . . A4 . | . . B4 .'),
  phrase('. . C5 . | . . A4 . | . . F4 . | . . A4 .'),
  phrase('. . F5 . | . . D5 . | . . A4 . | . . C5 .'),
  phrase('. . E5 . | . . B4 . | . . G4 . | . . B4 .'),
  phrase('. . A5 . | . . E5 . | . . C5 . | . . D5 .'),
  phrase('. . G5 . | . . D5 . | . . B4 . | . . D5 .'),
  phrase('. . F5 . | . . C5 . | . . G#4 . | . . E5 .'),
);
const MARGIN_BASS = seq(
  phrase('A2 _ . . | . . E2 . | A2 _ . . | . . . .'),
  phrase('F2 _ . . | . . C2 . | F2 _ . . | . . . .'),
  phrase('D2 _ . . | . . A1 . | D2 _ . . | . . . .'),
  phrase('E2 _ . . | . . B1 . | E2 _ . . | . . . .'),
  phrase('A2 _ . . | E2 . A2 . | A2 _ . . | . . . .'),
  phrase('G2 _ . . | D2 . G2 . | G2 _ . . | . . . .'),
  phrase('F2 _ . . | C2 . F2 . | F2 _ . . | . . . .'),
  phrase('E2 _ . . | B1 . E2 . | E2 _ . . | . . . .'),
);

const SENTENCE_CHORDS = chords(
  ['Bm', 'Gmaj7', 'Em7', 'F#7', 'Bm', 'A', 'Gmaj7', 'F#'],
  4,
);
const SENTENCE_MEL = seq(
  // Bars 1–4: urgent cathedral entrance — boss phase awakening
  phrase('F#5 . D5 F#5 | B5 _ . A5 | G5 . D5 G5 | F#5 _ . .'),
  phrase('B5 . G5 D5 | F#5 _ . E5 | D5 . B4 D5 | F#5 _ . .'),
  phrase('G5 . E5 B4 | D5 _ . G5 | B5 . G5 E5 | A5 _ . G5'),
  phrase('F#5 . C#5 A#4 | C#5 _ . E5 | F#5 . G5 F#5 | C#5 _ . .'),
  // Bars 5–8: fractal-cathedral climax ending on an unresolved open cadence
  phrase('D6 . B5 F#5 | D6 . C#6 B5 | B5 . F#5 D5 | B5 _ . A5'),
  phrase('C#6 . A5 E5 | C#6 . B5 A5 | A5 . E5 C#5 | E5 _ . F#5'),
  phrase('B5 . G5 D5 | F#5 . G5 B5 | D6 . B5 G5 | F#5 _ . E5'),
  phrase('F#5 . A#5 C#6 | E6 _ . C#6 | B5 . A#5 F#5 | _ _ . .'),
);
const SENTENCE_COUNTER = seq(
  phrase('B5 . F#5 . | D5 . F#5 . | B5 . F#5 . | D5 . B4 .'),
  phrase('B5 . G5 . | D5 . F#5 . | B5 . G5 . | D5 . F#5 .'),
  phrase('E6 . B5 . | G5 . E5 . | B5 . G5 . | E5 . G5 .'),
  phrase('F#6 . C#6 . | A#5 . F#5 . | C#6 . A#5 . | F#5 . E5 .'),
  phrase('F#6 . D6 . | B5 . F#5 . | D6 . B5 . | F#5 . D6 .'),
  phrase('E6 . C#6 . | A5 . E5 . | C#6 . A5 . | E5 . C#6 .'),
  phrase('D6 . B5 . | G5 . D5 . | B5 . G5 . | D5 . B5 .'),
  phrase('C#6 . A#5 . | F#5 . C#6 . | F#6 . E6 . | C#6 . . .'),
);
const SENTENCE_BASS = seq(
  phrase('B1 B1 B2 B1 | B1 . F#2 . | B1 B1 B2 B1 | A1 . G1 .'),
  phrase('G1 G1 G2 G1 | G1 . D2 . | G1 G1 G2 G1 | F#1 . E1 .'),
  phrase('E2 E2 E3 E2 | E2 . B2 . | E2 E2 E3 E2 | D2 . C#2 .'),
  phrase('F#1 F#1 F#2 F#1 | F#1 . C#2 . | F#1 . G#1 . | A#1 . C#2 .'),
  phrase('B1 B1 B2 B1 | F#2 . B1 . | B1 B1 B2 B1 | D2 . B1 .'),
  phrase('A1 A1 A2 A1 | E2 . A1 . | A1 A1 A2 A1 | C#2 . A1 .'),
  phrase('G1 G1 G2 G1 | D2 . G1 . | G1 G1 G2 G1 | B1 . G1 .'),
  phrase('F#1 F#1 F#2 F#1 | C#2 . F#1 . | F#1 . E1 . | F#1 . . .'),
);

export const LATENT_DRIFT_ARRANGEMENTS: Record<string, MusicArrangementFields> = {
  ld_quiet_embeddings: {
    voiceProfile: 'latent_glass',
    arpStyle: 'glass_harp',
    ...QUIET_CHORDS,
    melodyNotes: QUIET_MEL,
    counterNotes: QUIET_COUNTER,
    bassNotes: QUIET_BASS,
    drumPattern: DRUM_QUIET_PULSE,
    swing: 0.06,
  },
  ld_attention_heads: {
    voiceProfile: 'latent_glass',
    arpStyle: 'glass_harp',
    ...ATTENTION_CHORDS,
    melodyNotes: ATTENTION_MEL,
    counterNotes: ATTENTION_COUNTER,
    bassNotes: ATTENTION_BASS,
    drumPattern: DRUM_ATTENTION_POLY,
    swing: 0.08,
  },
  ld_temperature_bloom: {
    voiceProfile: 'latent_glass',
    arpStyle: 'glass_harp',
    ...BLOOM_CHORDS,
    melodyNotes: BLOOM_MEL,
    counterNotes: BLOOM_COUNTER,
    bassNotes: BLOOM_BASS,
    drumPattern: DRUM_BLOOM_DRIVE,
    sidechain: true,
    swing: 0.04,
  },
  ld_margin_notes: {
    voiceProfile: 'latent_glass',
    arpStyle: 'glass_harp',
    ...MARGIN_CHORDS,
    melodyNotes: MARGIN_MEL,
    counterNotes: MARGIN_COUNTER,
    bassNotes: MARGIN_BASS,
    drumPattern: DRUM_MARGIN_CHAMBER,
    swing: 0.1,
  },
  ld_unfinished_sentence: {
    voiceProfile: 'latent_glass',
    arpStyle: 'glass_harp',
    ...SENTENCE_CHORDS,
    melodyNotes: SENTENCE_MEL,
    counterNotes: SENTENCE_COUNTER,
    bassNotes: SENTENCE_BASS,
    drumPattern: DRUM_SENTENCE_FINALE,
    sidechain: true,
  },
};

export const LATENT_DRIFT_MUSIC_BANK: ArcadeTrackDef[] = [
  {
    id: 'ld_quiet_embeddings',
    title: 'Quiet Embeddings (Lydian Awakening)',
    theme: 'latent_drift',
    bpm: 108,
    feel: 'orchestral',
    roots: [87.31, 98.0, 82.41, 110.0],
    chords: QUIET_CHORDS.chordVoicings.slice(0, 4) as [number[], number[], number[], number[]],
    arpPattern: [0, 2, 1, 3, -1, 2, 0, 3, 1, -1, 2, 3, 0, 2, -1, 1],
    leadPattern: [3, -1, 2, -1, 1, -1, 2, -1, 3, -1, 0, -1, 2, -1, -1, -1],
    leadWave: 'triangle',
    bassWave: 'sine',
    drumStyle: 'breakbeat',
    ...LATENT_DRIFT_ARRANGEMENTS.ld_quiet_embeddings,
  },
  {
    id: 'ld_attention_heads',
    title: 'Eight Attention Heads (Interlocking Pulse)',
    theme: 'latent_drift',
    bpm: 126,
    feel: 'synth_acid',
    roots: [73.42, 98.0, 58.27, 65.41],
    chords: ATTENTION_CHORDS.chordVoicings.slice(0, 4) as [number[], number[], number[], number[]],
    arpPattern: [0, 1, 2, 3, 2, 1, 3, 0, 1, 3, 2, 0, 3, 2, 1, -1],
    leadPattern: [2, -1, 3, 1, -1, 2, 0, 3, -1, 1, 2, -1, 3, 2, 1, -1],
    leadWave: 'triangle',
    bassWave: 'sine',
    drumStyle: 'breakbeat',
    ...LATENT_DRIFT_ARRANGEMENTS.ld_attention_heads,
  },
  {
    id: 'ld_temperature_bloom',
    title: 'Temperature Bloom (0.85 Drift)',
    theme: 'latent_drift',
    bpm: 134,
    feel: 'synth_acid',
    roots: [69.3, 55.0, 82.41, 61.74],
    chords: BLOOM_CHORDS.chordVoicings.slice(0, 4) as [number[], number[], number[], number[]],
    arpPattern: [0, 2, 3, 1, 2, 3, 0, 2, 1, 3, 2, 3, 0, 2, 1, 3],
    leadPattern: [3, -1, 2, 3, -1, 1, 2, -1, 3, 2, -1, 0, 2, -1, 3, -1],
    leadWave: 'triangle',
    bassWave: 'sine',
    drumStyle: 'breakbeat',
    ...LATENT_DRIFT_ARRANGEMENTS.ld_temperature_bloom,
  },
  {
    id: 'ld_margin_notes',
    title: 'Notes in the Margin (Ghost Duet)',
    theme: 'latent_drift',
    bpm: 114,
    feel: 'orchestral',
    roots: [110.0, 87.31, 73.42, 82.41],
    chords: MARGIN_CHORDS.chordVoicings.slice(0, 4) as [number[], number[], number[], number[]],
    arpPattern: [0, -1, 2, 1, -1, 3, 0, -1, 2, 1, -1, 3, -1, 2, 0, -1],
    leadPattern: [2, -1, -1, 1, -1, 0, -1, 2, -1, 3, -1, -1, 1, -1, 2, -1],
    leadWave: 'sine',
    bassWave: 'sine',
    drumStyle: 'breakbeat',
    ...LATENT_DRIFT_ARRANGEMENTS.ld_margin_notes,
  },
  {
    id: 'ld_unfinished_sentence',
    title: 'The Unfinished Sentence (Cathedral Finale)',
    theme: 'latent_drift',
    bpm: 148,
    feel: 'orchestral',
    roots: [61.74, 49.0, 82.41, 46.25],
    chords: SENTENCE_CHORDS.chordVoicings.slice(0, 4) as [number[], number[], number[], number[]],
    arpPattern: [0, 3, 1, 2, 3, 1, 2, 0, 3, 2, 1, 3, 0, 2, 3, 1],
    leadPattern: [3, 2, 1, 3, 2, -1, 3, 2, 1, 2, 3, -1, 2, 1, 3, -1],
    leadWave: 'triangle',
    bassWave: 'sine',
    drumStyle: 'industrial',
    ...LATENT_DRIFT_ARRANGEMENTS.ld_unfinished_sentence,
  },
];
