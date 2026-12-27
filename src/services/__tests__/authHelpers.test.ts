import { describe, expect, it } from 'vitest';
import { extractOAuthDefaults, extractOAuthErrorFromUrl } from '../gameApi';

describe('Google OAuth helpers', () => {
  it('extracts Google profile name with priority, email fallback, and 40-char clamping', () => {
    expect(
      extractOAuthDefaults({ username: 'CustomName', full_name: 'Full Name' }, 'a@b.com').username,
    ).toBe('CustomName');
    expect(
      extractOAuthDefaults({ full_name: 'Siti Aminah' }, 'siti@gmail.com').username,
    ).toBe('Siti Aminah');
    expect(
      extractOAuthDefaults({ name: 'Ahmad Ali' }, 'ahmad@gmail.com').username,
    ).toBe('Ahmad Ali');
    expect(extractOAuthDefaults({}, 'kopiboss@gmail.com').username).toBe('kopiboss');
    expect(
      extractOAuthDefaults({ full_name: 'X'.repeat(60) }, 'long@gmail.com').username.length,
    ).toBe(40);
  });

  it('falls back to pending pre-OAuth gender, language, and avatar preferences', () => {
    const res = extractOAuthDefaults(
      { full_name: 'Mei Ling' },
      'mei@gmail.com',
      {
        gender: 'female',
        language: 'zh',
        avatarConfig: {
          hairStyle: 'bun',
          hairColor: '#111111',
          topColor: '#FF0000',
          bottomColor: '#000000',
          accessory: 'glasses',
        },
      },
    );
    expect(res.gender).toBe('female');
    expect(res.language).toBe('zh');
    expect(res.avatarConfig.hairStyle).toBe('bun');
    expect(res.avatarConfig.accessory).toBe('glasses');
  });

  it('parses OAuth errors from search or hash and returns null on clean URLs', () => {
    expect(extractOAuthErrorFromUrl('?error_description=Access+denied', '')).toBe('Access denied');
    expect(extractOAuthErrorFromUrl('', '#error=server_error&error_description=Bad%20callback')).toBe(
      'Bad callback',
    );
    expect(extractOAuthErrorFromUrl('?code=abc123', '')).toBeNull();
    expect(extractOAuthErrorFromUrl('', '')).toBeNull();
  });
});
