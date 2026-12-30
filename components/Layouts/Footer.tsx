import Link from 'next/link';

const Footer = () => {
    return (
        <div className="p-6 pt-0 mt-auto flex flex-col items-center justify-between gap-2 text-center text-xs dark:text-white-dark sm:flex-row ltr:sm:text-left rtl:sm:text-right">
            <span>© {new Date().getFullYear()}. Repute All rights reserved.</span>
            <div className="flex items-center gap-4">
                <Link
                    href="/privacy-policy"
                    className="font-medium text-[#246b45] hover:underline dark:text-emerald-400"
                >
                    Privacy Policy
                </Link>
                <Link
                    href="/terms-and-conditions"
                    className="font-medium text-[#246b45] hover:underline dark:text-emerald-400"
                >
                    Terms &amp; Conditions
                </Link>
                <Link
                    href="/account-delete"
                    className="font-medium text-[#246b45] hover:underline dark:text-emerald-400"
                >
                    Delete Account
                </Link>
            </div>
        </div>
    );
};

export default Footer;
