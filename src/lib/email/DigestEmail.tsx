import {
  Html,
  Head,
  Body,
  Container,
  Heading,
  Text,
  Button,
  Hr,
  Preview,
  Section,
  Row,
  Column,
} from "@react-email/components";

export interface DigestJob {
  title: string;
  companyName: string;
  location: string | null;
  isRemote: boolean;
  experienceLevel: string | null;
  applyUrl: string;
  slug: string;
}

interface Props {
  jobs: DigestJob[];
  frequency: string;
  unsubscribeUrl: string;
  baseUrl: string;
}

export default function DigestEmail({ jobs, frequency, unsubscribeUrl, baseUrl }: Props) {
  return (
    <Html>
      <Head />
      <Preview>
        {`${jobs.length} new robotics ${jobs.length === 1 ? "job" : "jobs"} matching your alert`}
      </Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={h1}>Your {frequency} robotics job digest</Heading>
          <Text style={subtext}>
            {jobs.length} new {jobs.length === 1 ? "job" : "jobs"} matching your
            saved criteria.
          </Text>
          <Hr style={hr} />
          {jobs.map((job, i) => (
            <Section key={i} style={jobCard}>
              <Row>
                <Column>
                  <Text style={jobTitle}>{job.title}</Text>
                  <Text style={jobMeta}>
                    {job.companyName}
                    {job.location ? ` · ${job.location}` : ""}
                    {job.isRemote ? " · Remote" : ""}
                    {job.experienceLevel ? ` · ${job.experienceLevel}` : ""}
                  </Text>
                </Column>
              </Row>
              <Button
                href={`${baseUrl}/jobs/${job.slug}`}
                style={applyBtn}
              >
                View job
              </Button>
            </Section>
          ))}
          <Hr style={hr} />
          <Text style={footer}>
            You&apos;re receiving this because you signed up for job alerts on
            RoboJobs.{" "}
            <a href={unsubscribeUrl} style={link}>
              Unsubscribe
            </a>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const body = { backgroundColor: "#f4f4f5", fontFamily: "sans-serif" };
const container = {
  margin: "40px auto",
  padding: "24px",
  backgroundColor: "#ffffff",
  borderRadius: "8px",
  maxWidth: "560px",
};
const h1 = { fontSize: "22px", fontWeight: "700", color: "#09090b", margin: "0 0 4px" };
const subtext = { fontSize: "14px", color: "#71717a", margin: "0 0 16px" };
const hr = { borderColor: "#e4e4e7", margin: "20px 0" };
const jobCard = {
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  padding: "16px",
  marginBottom: "12px",
};
const jobTitle = {
  fontSize: "16px",
  fontWeight: "600",
  color: "#09090b",
  margin: "0 0 4px",
};
const jobMeta = { fontSize: "13px", color: "#71717a", margin: "0 0 12px" };
const applyBtn = {
  display: "inline-block",
  backgroundColor: "#2563eb",
  color: "#ffffff",
  padding: "8px 16px",
  borderRadius: "5px",
  fontWeight: "600",
  fontSize: "13px",
  textDecoration: "none",
};
const footer = { fontSize: "12px", color: "#a1a1aa", marginTop: "8px" };
const link = { color: "#2563eb" };
