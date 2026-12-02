type JsonLdProps = {
  data: unknown;
  id?: string;
};

function serializeJsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function JsonLd({ data, id }: JsonLdProps) {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: serializeJsonLd(data)
      }}
      id={id}
      type="application/ld+json"
    />
  );
}
