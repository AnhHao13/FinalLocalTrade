import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Preview,
  Section,
  Tailwind,
  Text,
} from '@react-email/components';
import { ReactElement } from 'react';

interface VerifyEmailProps {
  code: string;
  title: string;
}

const logoUrl =
  'https://res.cloudinary.com/dbmwmhjxv/image/upload/v1767705431/logo-ngang_gvwl3f.png';

export default function OTPEmail({
  code,
  title,
}: VerifyEmailProps): ReactElement {
  return (
    <Html>
      <Head>
        <title>{title}</title>
      </Head>
      <Tailwind>
        <Body className="bg-white font-aws text-[#212121]">
          <Preview>{`Your email verification code is ${code}`}</Preview>
          <Container className="p-5 mx-auto bg-[#eee]">
            <Section className="bg-white">
              <Section className="bg-[#F6F1FE] py-5 text-center">
                <Img
                  src={logoUrl}
                  width="180"
                  height="48"
                  alt="Local Trade's Logo"
                  className="mx-auto inline-block"
                />
              </Section>
              <Section className="py-[25px] px-[35px]">
                <Heading className="text-[#333] text-[20px] font-bold mb-[15px]">
                  Verify your email address
                </Heading>
                <Text className="text-[#333] text-[14px] leading-[24px] mt-6 mb-[14px] mx-0">
                  Thanks for starting the new <b>Local Trade</b> account
                  creation process. We want to make sure it's really you. Please
                  enter the following verification code when prompted. If you
                  don&apos;t want to create an account, you can ignore this
                  message.
                </Text>
                <Section className="text-center">
                  <Text className="text-[#333] m-0 text-center text-[14px]">
                    <strong>Verification code</strong>
                  </Text>
                  <Text
                    className="text-[#333] text-[36px] my-[10px] mx-0 text-center"
                    style={{ fontWeight: 'bold' }}
                  >
                    {code}
                  </Text>
                  <Text className="text-[#333] text-[14px] m-0 text-center">
                    (This code is valid for 5 minutes)
                  </Text>
                </Section>
              </Section>
              <Hr />
              <Section className="py-[25px] px-[35px]">
                <Text className="text-[#333] text-[14px] m-0">
                  Local Trade will never email you and ask you to disclose or
                  verify your password, credit card, or banking account number.
                </Text>
              </Section>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}

OTPEmail.PreviewProps = {
  code: '596853',
  title: 'Email Verification',
} satisfies VerifyEmailProps;
