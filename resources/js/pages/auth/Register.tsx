import { Form, Link } from '@inertiajs/react';

import {
    AuthDivider,
    AuthLayout,
    GoogleLink,
    inlineLinkClass,
    primaryButtonClass,
    TextField,
} from '../../components/auth';

export default function Register() {
    return (
        <AuthLayout
            title="Daftar"
            heading="Buat akun baru"
            description="Isi data di bawah untuk mulai menggunakan Jejak Belajar."
            footer={
                <p>
                    Sudah punya akun?{' '}
                    <Link href="/login" className={inlineLinkClass}>
                        Masuk di sini
                    </Link>
                </p>
            }
        >
            <Form action="/register" method="post" className="mt-6">
                {({ errors, processing }) => (
                    <div className="flex flex-col gap-5">
                        <TextField
                            id="name"
                            name="name"
                            label="Nama lengkap"
                            autoComplete="name"
                            autoFocus
                            required
                            placeholder="Nama lengkap Anda"
                            error={errors.name}
                        />

                        <TextField
                            id="email"
                            name="email"
                            type="email"
                            label="Email"
                            autoComplete="email"
                            required
                            placeholder="nama@sekolah.sch.id"
                            error={errors.email}
                        />

                        <div>
                            <TextField
                                id="password"
                                name="password"
                                label="Kata sandi"
                                autoComplete="new-password"
                                required
                                revealable
                                error={errors.password}
                            />
                            <p className="mt-2 text-[14px] leading-relaxed text-[#4B5B53]">Minimal 8 karakter.</p>
                        </div>

                        <TextField
                            id="password_confirmation"
                            name="password_confirmation"
                            label="Konfirmasi kata sandi"
                            autoComplete="new-password"
                            required
                            revealable
                            error={errors.password_confirmation}
                        />

                        <button type="submit" disabled={processing} className={primaryButtonClass}>
                            {processing ? 'Memproses…' : 'Daftar'}
                        </button>
                    </div>
                )}
            </Form>

            <AuthDivider />

            <GoogleLink href="/auth/google" label="Daftar dengan Google" />
        </AuthLayout>
    );
}
