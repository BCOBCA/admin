import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

export function SystemErrorIllustration() {
  return <Svg width="100%" height="100%" viewBox="0 0 480 250" aria-hidden={true}>
    <Path d="M28 208C1 180 22 145 57 147C51 94 92 72 131 84C139 32 208 20 238 59C275 0 352 26 351 82C410 58 449 102 431 144C485 154 489 205 448 218H52Z" fill="#EDF2FC" />
    <Ellipse cx={246} cy={228} rx={205} ry={10} fill="#E4E9F3" />
    <G transform="rotate(3 322 119)">
      <Rect x={231} y={28} width={202} height={153} rx={13} fill="#52627E" />
      <Rect x={238} y={35} width={188} height={130} rx={7} fill="#DDE4F0" />
      <Path d="M245 35H419Q426 35 426 42V55H238V42Q238 35 245 35" fill="#C9D2E4" />
      <Circle cx={249} cy={45} r={3} fill="#8C9BB5" /><Circle cx={260} cy={45} r={3} fill="#8C9BB5" /><Circle cx={271} cy={45} r={3} fill="#8C9BB5" />
      <Path d="M292 180H370L377 209H283Z" fill="#70819C" /><Rect x={269} y={208} width={121} height={9} rx={4} fill="#52627E" />
      <Path d="M322 69Q328 59 334 69L369 127Q375 138 363 138H293Q281 138 287 127Z" fill="#DF4552" />
      <Path d="M328 85V109" stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" /><Circle cx={328} cy={122} r={4} fill="#FFFFFF" />
    </G>
    {[0, 1, 2].map(index => <G key={index}>
      <Rect x={83} y={72 + index * 43} width={112} height={39} rx={8} fill={index === 1 ? '#596C87' : '#4C5D78'} />
      <Rect x={94} y={84 + index * 43} width={29} height={11} rx={3} fill="#354660" />
      <Circle cx={148} cy={90 + index * 43} r={4} fill="#EE7278" /><Circle cx={161} cy={90 + index * 43} r={4} fill="#E55561" /><Circle cx={174} cy={90 + index * 43} r={4} fill="#EE7278" />
    </G>)}
    <Path d="M72 75L57 69M81 59L70 46M96 53L93 35" fill="none" stroke="#E85660" strokeWidth={4} strokeLinecap="round" />
    <Path d="M31 179H79L88 233H23Z" fill="#DF4552" /><Path d="M43 180V170C43 150 68 150 68 170V180" fill="none" stroke="#56617A" strokeWidth={3} />
    <Path d="M42 197H47L51 214H68L73 202H49" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /><Circle cx={54} cy={222} r={2.5} fill="#FFFFFF" /><Circle cx={66} cy={222} r={2.5} fill="#FFFFFF" />
    <Rect x={86} y={200} width={41} height={33} rx={3} fill="#E8B488" /><Path d="M86 207L94 194H119L127 207" fill="#F0C49C" /><Path d="M104 195V232" stroke="#F8D5B1" strokeWidth={7} />
    <Ellipse cx={224} cy={235} rx={70} ry={10} fill="#D8E0EE" />
    <Path d="M200 173C181 184 177 212 190 228H243C256 211 250 184 235 174Z" fill="#D5DDE9" stroke="#9BAAC1" strokeWidth={2} />
    <Path d="M207 181L202 208H234L228 181" fill="#F9FAFE" /><Rect x={210} y={192} width={16} height={5} rx={2} fill="#A5B3C9" />
    <Path d="M192 183Q175 185 171 206L183 213L199 192" fill="#E9EDF5" stroke="#9BAAC1" strokeWidth={2} />
    <Path d="M245 186Q263 188 267 209L255 216L238 193" fill="#E9EDF5" stroke="#9BAAC1" strokeWidth={2} />
    <G transform="rotate(-8 216 144)">
      <Rect x={166} y={115} width={104} height={65} rx={28} fill="#F8FAFF" stroke="#99A8BF" strokeWidth={3} />
      <Rect x={176} y={125} width={84} height={44} rx={17} fill="#35465F" />
      <Rect x={158} y={133} width={12} height={29} rx={6} fill="#E35B65" /><Rect x={267} y={133} width={10} height={29} rx={5} fill="#E35B65" />
      <Path d="M194 138L205 149M205 138L194 149M233 138L244 149M244 138L233 149M209 160Q218 149 229 160" fill="none" stroke="#EE6872" strokeWidth={3} strokeLinecap="round" />
      <Path d="M218 114V102" stroke="#7C8BA4" strokeWidth={3} /><Rect x={207} y={97} width={22} height={5} rx={2.5} fill="#E35B65" />
    </G>
    <Ellipse cx={196} cy={225} rx={15} ry={20} fill="#62738E" transform="rotate(-18 196 225)" /><Ellipse cx={247} cy={225} rx={15} ry={20} fill="#62738E" transform="rotate(18 247 225)" />
  </Svg>;
}
