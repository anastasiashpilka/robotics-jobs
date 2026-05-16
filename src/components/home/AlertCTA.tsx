import AlertInput from "./AlertInput";

export default function AlertCTA() {
  return (
    <section className="border-t border-border bg-muted/30 py-16">
      <div className="mx-auto flex max-w-screen-2xl flex-col items-center gap-4 px-6 text-center sm:px-10">
        <h2 className="text-3xl font-bold">Get new robotics jobs in your inbox</h2>
        <p className="text-muted-foreground">
          Be the first to hear about roles that match your skills.
        </p>
        <AlertInput />
      </div>
    </section>
  );
}
