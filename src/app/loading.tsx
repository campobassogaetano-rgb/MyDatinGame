
import Image from 'next/image';

export default function Loading() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-background">
      <div className="text-center">
        <div className="flex flex-col items-center justify-center">
            <Image
                src="https://firebasestorage.googleapis.com/v0/b/lettrix-duel-2-11861071-19ec6.firebasestorage.app/o/11zon_cropped.png?alt=media&token=5d8bee00-f0b3-4cd5-bf27-cffb5d7c2000"
                alt="Lettrix Logo"
                width={300}
                height={100}
                className="lettrix-pulse"
                priority
            />
            <p className="text-3xl font-bold text-primary lettrix-pulse mt-4">GiocaConAmici.it</p>
        </div>
      </div>
    </div>
  );
}
