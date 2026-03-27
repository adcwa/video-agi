import {loadFont as loadDotGothic} from '@remotion/google-fonts/DotGothic16';
import {loadFont as loadPressStart} from '@remotion/google-fonts/PressStart2P';

// Load pixel fonts — called once at startup before any composition renders
export const loadPixelFonts = () => {
  loadDotGothic();   // CJK pixel font: "DotGothic16"
  loadPressStart();  // Latin pixel font: "Press Start 2P"
};

// Font family name constants — use these in style props
export const FONT_PIXEL_EN = 'Press Start 2P';
export const FONT_PIXEL_CJK = 'DotGothic16';
