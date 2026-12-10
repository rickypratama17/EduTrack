import { Form, Link } from '@inertiajs/react';

import {
    AuthDivider,
    AuthLayout,
    GoogleLink,
    inlineLinkClass,
    primaryButtonClass,
    TextField,
} from '../../components/auth';

export default function Login() {
    return (
        <AuthLayout
            title="Masuk"
            heading="Masuk ke akun Anda"
            description="Gunakan email dan kata sandi yang diberikan oleh admin sekolah."
            footer={
                <div className="space-y-1">
                    <p>
                        Belum punya akun?{' '}
                        <Link href="/register" className={inlineLinkClass}>
                            Daftar di sini
                        </Link>
                    </p>
                    <p>Butuh bantuan masuk? Hubungi admin sekolah.</p>
                </div>
            }
        >
            <Form action="/login" method="post" className="mt-6">
                {({ errors, processing }) => (
                    <div className="flex flex-col gap-5">
                        <TextField
                            id="email"
                            name="email"
                            type="email"
                            label="Email"
                            autoComplete="username"
                            autoFocus
                            required
                            placeholder="nama@sekolah.sch.id"
                            error={errors.email}
                        />

                        <TextField
                            id="password"
                            name="password"
                            label="Kata sandi"
                            autoComplete="current-password"
                            required
                            revealable
                            error={errors.password}
                        />

                        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[16px] text-[#25332C]">
                            <input
                                type="checkbox"
                                name="remember"
                                value="1"
                                className="h-5 w-5 shrink-0 accent-[#14603F]"
                            />
                            Ingat saya di perangkat ini
                        </label>

                        <button type="submit" disabled={processing} className={primaryButtonClass}>
                            {processing ? 'Memproses…' : 'Masuk'}
                        </button>
                    </div>
                )}
            </Form>

            <AuthDivider />

            <GoogleLink href="/auth/google" label="Masuk dengan Google" />
        </AuthLayout>
    );
}
