import { cssInterop } from 'nativewind';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

// Third-party components are not registered with NativeWind by default, so a
// `className` passed to them is silently dropped (padding, radius and layout
// classes are lost). Register them once at app start-up.
cssInterop(LinearGradient, { className: 'style' });
cssInterop(BlurView, { className: 'style' });
