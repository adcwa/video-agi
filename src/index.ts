import {registerRoot} from 'remotion';
import {RemotionRoot} from './Root';
import {loadPixelFonts} from './fonts';

loadPixelFonts();
registerRoot(RemotionRoot);
